import { randomUUID } from 'node:crypto';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import { count, eq, inArray } from 'drizzle-orm';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { DATABASE, Database } from '../src/database/database';
import { seedProducts } from '../src/database/seed-data';
import { customersTable } from '../src/modules/customers/infrastructure/persistence/customer.schema';
import { deliveriesTable } from '../src/modules/deliveries/infrastructure/persistence/delivery.schema';
import { productsTable } from '../src/modules/products/infrastructure/persistence/product.schema';
import { stockTable } from '../src/modules/stock/infrastructure/persistence/stock.schema';
import { SettleTransactionUseCase } from '../src/modules/transactions/application/settle-transaction.use-case';
import { PaymentGateway } from '../src/modules/transactions/domain/payment-gateway';
import {
  FAKE_CARD_TOKENS,
  FakePaymentGateway,
} from '../src/modules/transactions/infrastructure/payment-gateway/fake-payment-gateway';
import { transactionsTable } from '../src/modules/transactions/infrastructure/persistence/transaction.schema';
import { aSignedTransactionEvent } from '../src/modules/transactions/testing/signed-event.helper';

const CONCURRENT_SETTLES = 5;
const INITIAL_UNITS = 10;
const PRICE_IN_CENTS = 15_000_000;

describe('Transactions (e2e)', () => {
  let app: NestExpressApplication;
  let database: Database;
  const paymentGateway = new FakePaymentGateway();
  // Its own product and customer, so the purchases never change the seeded stock.
  const testProductId = randomUUID();
  const customerEmail = `e2e-${testProductId}@example.com`;

  const aBody = (cardToken: string = FAKE_CARD_TOKENS.approved) => ({
    productId: testProductId,
    quantity: 1,
    customer: { fullName: 'Ana Gómez', email: customerEmail, phone: '3001234567' },
    delivery: { address: 'Calle 10 # 20-30', city: 'Medellín', department: 'Antioquia' },
    payment: {
      cardToken,
      installments: 1,
      cardBrand: 'visa',
      cardLastFour: '4242',
      acceptanceToken: 'acceptance-token',
      acceptPersonalAuth: 'personal-auth-token',
    },
  });

  const http = () => request(app.getHttpServer());

  const availableUnits = async (productId = testProductId): Promise<number> => {
    const [row] = await database
      .select({ availableUnits: stockTable.availableUnits })
      .from(stockTable)
      .where(eq(stockTable.productId, productId));
    return row.availableUnits;
  };

  const deliveriesOf = async (transactionId: string): Promise<number> => {
    const [row] = await database
      .select({ total: count() })
      .from(deliveriesTable)
      .where(eq(deliveriesTable.transactionId, transactionId));
    return row.total;
  };

  const createTransaction = async (cardToken: string) => {
    const response = await http().post('/api/v1/transactions').send(aBody(cardToken)).expect(201);
    return response.body as { id: string; reference: string; status: string };
  };

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PaymentGateway)
      .useValue(paymentGateway)
      // This suite creates more transactions than the checkout limit; http.e2e-spec.ts covers it.
      .overrideProvider(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();

    database = app.get<Database>(DATABASE);
    await database.insert(productsTable).values({
      id: testProductId,
      name: 'E2E transactions product',
      description: 'Created by transactions.e2e-spec.ts',
      imageUrl: '/images/products/e2e.webp',
      priceInCents: PRICE_IN_CENTS,
      currency: 'COP',
    });
    await database
      .insert(stockTable)
      .values({ productId: testProductId, availableUnits: INITIAL_UNITS });
  });

  afterAll(async () => {
    const transactionIds = database
      .select({ id: transactionsTable.id })
      .from(transactionsTable)
      .innerJoin(customersTable, eq(customersTable.id, transactionsTable.customerId))
      .where(eq(customersTable.email, customerEmail));
    await database
      .delete(deliveriesTable)
      .where(inArray(deliveriesTable.transactionId, transactionIds));
    await database.delete(transactionsTable).where(inArray(transactionsTable.id, transactionIds));
    await database.delete(customersTable).where(eq(customersTable.email, customerEmail));
    await database.delete(stockTable).where(eq(stockTable.productId, testProductId));
    await database.delete(productsTable).where(eq(productsTable.id, testProductId));
    await app.close();
  });

  describe('GET /api/v1/checkout/quote', () => {
    it('prices a seeded product with the fees', async () => {
      const product = seedProducts[0];

      const response = await http()
        .get('/api/v1/checkout/quote')
        .query({ productId: product.id, quantity: 2 })
        .expect(200);

      expect(response.body).toEqual({
        productId: product.id,
        quantity: 2,
        productAmountInCents: product.priceInCents * 2,
        baseFeeInCents: 300_000,
        deliveryFeeInCents: 1_000_000,
        totalInCents: product.priceInCents * 2 + 1_300_000,
        currency: 'COP',
      });
    });

    it('answers 400 INVALID_QUANTITY for a quantity out of range', async () => {
      const response = await http()
        .get('/api/v1/checkout/quote')
        .query({ productId: testProductId, quantity: 6 })
        .expect(400);

      expect(response.body).toEqual({
        statusCode: 400,
        code: 'INVALID_QUANTITY',
        message: `Quantity 6 is not allowed for product ${testProductId}`,
      });
    });

    it('answers 400 VALIDATION_ERROR when the product id is not a UUID', async () => {
      const response = await http()
        .get('/api/v1/checkout/quote')
        .query({ productId: 'nope', quantity: 1 })
        .expect(400);

      expect(response.body).toMatchObject({ statusCode: 400, code: 'VALIDATION_ERROR' });
    });

    it('answers 404 PRODUCT_NOT_FOUND for an unknown product', async () => {
      const response = await http()
        .get('/api/v1/checkout/quote')
        .query({ productId: randomUUID(), quantity: 1 })
        .expect(404);

      expect(response.body.code).toBe('PRODUCT_NOT_FOUND');
    });
  });

  describe('POST /api/v1/transactions', () => {
    it('approves the purchase, creates the delivery and takes one unit', async () => {
      const unitsBefore = await availableUnits();

      const response = await http().post('/api/v1/transactions').send(aBody()).expect(201);

      expect(response.body).toEqual({
        id: expect.any(String),
        reference: `ORBY-${response.body.id}`,
        status: 'APPROVED',
        productId: testProductId,
        productName: 'E2E transactions product',
        quantity: 1,
        productAmountInCents: PRICE_IN_CENTS,
        baseFeeInCents: 300_000,
        deliveryFeeInCents: 1_000_000,
        totalInCents: PRICE_IN_CENTS + 1_300_000,
        currency: 'COP',
        installments: 1,
        cardBrand: 'visa',
        cardLastFour: '4242',
        delivery: {
          fullName: 'Ana Gómez',
          address: 'Calle 10 # 20-30',
          city: 'Medellín',
          department: 'Antioquia',
        },
        createdAt: expect.any(String),
      });
      expect(await availableUnits()).toBe(unitsBefore - 1);
      expect(await deliveriesOf(response.body.id)).toBe(1);

      const fetched = await http().get(`/api/v1/transactions/${response.body.id}`).expect(200);
      expect(fetched.body).toEqual(response.body);
    });

    it('declines the purchase and gives the unit back', async () => {
      const unitsBefore = await availableUnits();

      const transaction = await createTransaction(FAKE_CARD_TOKENS.declined);

      expect(transaction.status).toBe('DECLINED');
      expect(await availableUnits()).toBe(unitsBefore);
      expect(await deliveriesOf(transaction.id)).toBe(0);
    });

    it('answers 409 OUT_OF_STOCK without charging when no units are left', async () => {
      const soldOut = seedProducts.find((product) => product.availableUnits === 0);
      const chargesBefore = paymentGateway.charges.length;

      const response = await http()
        .post('/api/v1/transactions')
        .send({ ...aBody(), productId: soldOut?.id })
        .expect(409);

      expect(response.body).toEqual({
        statusCode: 409,
        code: 'OUT_OF_STOCK',
        message: `Product ${soldOut?.id} does not have enough units`,
      });
      expect(paymentGateway.charges).toHaveLength(chargesBefore);
      expect(await availableUnits(soldOut?.id)).toBe(0);
    });

    it('answers 400 VALIDATION_ERROR for an invalid body', async () => {
      const body = aBody();

      const response = await http()
        .post('/api/v1/transactions')
        .send({
          ...body,
          customer: { ...body.customer, phone: '12345' },
          payment: { ...body.payment, installments: 5, cardBrand: 'amex' },
        })
        .expect(400);

      expect(response.body.code).toBe('VALIDATION_ERROR');
      expect(response.body.message).toContain('customer.phone');
      expect(response.body.message).toContain('payment.installments');
      expect(response.body.message).toContain('payment.cardBrand');
    });

    it('answers 400 VALIDATION_ERROR for a field the schema does not have', async () => {
      const response = await http()
        .post('/api/v1/transactions')
        .send({ ...aBody(), status: 'APPROVED' })
        .expect(400);

      expect(response.body).toEqual({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'Unrecognized key: "status"',
      });
    });

    it('answers 400 VALIDATION_ERROR for malformed JSON', async () => {
      const response = await http()
        .post('/api/v1/transactions')
        .set('Content-Type', 'application/json')
        .send('{"productId":')
        .expect(400);

      expect(response.body).toMatchObject({ statusCode: 400, code: 'VALIDATION_ERROR' });
    });
  });

  describe('GET /api/v1/transactions/:id', () => {
    it('settles a PENDING transaction once the payment gateway approved it', async () => {
      const pending = await createTransaction(FAKE_CARD_TOKENS.pending);
      expect(pending.status).toBe('PENDING');

      const response = await http().get(`/api/v1/transactions/${pending.id}`).expect(200);

      expect(response.body.status).toBe('APPROVED');
      expect(await deliveriesOf(pending.id)).toBe(1);
    });

    it('answers 404 TRANSACTION_NOT_FOUND for an unknown id', async () => {
      const missingId = randomUUID();

      const response = await http().get(`/api/v1/transactions/${missingId}`).expect(404);

      expect(response.body).toEqual({
        statusCode: 404,
        code: 'TRANSACTION_NOT_FOUND',
        message: `Transaction ${missingId} not found`,
      });
    });

    it('answers 400 VALIDATION_ERROR when the id is not a UUID', async () => {
      const response = await http().get('/api/v1/transactions/not-a-uuid').expect(400);

      expect(response.body.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/v1/payment-gateway/events', () => {
    it('settles the transaction of a valid event and acknowledges repeats', async () => {
      const unitsBefore = await availableUnits();
      const pending = await createTransaction(FAKE_CARD_TOKENS.pending);
      const event = aSignedTransactionEvent({ reference: pending.reference, status: 'DECLINED' });

      await http().post('/api/v1/payment-gateway/events').send(event).expect(200);
      await http().post('/api/v1/payment-gateway/events').send(event).expect(200);

      const response = await http().get(`/api/v1/transactions/${pending.id}`).expect(200);
      expect(response.body.status).toBe('DECLINED');
      expect(await availableUnits()).toBe(unitsBefore);
    });

    it('answers 401 INVALID_EVENT_SIGNATURE for a wrong checksum', async () => {
      const pending = await createTransaction(FAKE_CARD_TOKENS.pending);
      const forged = aSignedTransactionEvent({
        reference: pending.reference,
        status: 'APPROVED',
        secret: 'not-the-events-secret',
      });

      const response = await http().post('/api/v1/payment-gateway/events').send(forged).expect(401);

      expect(response.body).toEqual({
        statusCode: 401,
        code: 'INVALID_EVENT_SIGNATURE',
        message: 'The event signature is not valid',
      });
      const [row] = await database
        .select({ status: transactionsTable.status })
        .from(transactionsTable)
        .where(eq(transactionsTable.id, pending.id));
      expect(row.status).toBe('PENDING');
    });
  });

  it(`creates exactly one delivery when ${CONCURRENT_SETTLES} settles race`, async () => {
    const pending = await createTransaction(FAKE_CARD_TOKENS.pending);
    const settleTransaction = app.get(SettleTransactionUseCase);

    const results = await Promise.all(
      Array.from({ length: CONCURRENT_SETTLES }, () =>
        settleTransaction.execute(pending.id, 'APPROVED'),
      ),
    );

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(await deliveriesOf(pending.id)).toBe(1);
  });

  it(`gives the units back once when ${CONCURRENT_SETTLES} declines race`, async () => {
    const pending = await createTransaction(FAKE_CARD_TOKENS.pending);
    const unitsWhileReserved = await availableUnits();
    const settleTransaction = app.get(SettleTransactionUseCase);

    await Promise.all(
      Array.from({ length: CONCURRENT_SETTLES }, () =>
        settleTransaction.execute(pending.id, 'DECLINED'),
      ),
    );

    expect(await availableUnits()).toBe(unitsWhileReserved + 1);
  });
});
