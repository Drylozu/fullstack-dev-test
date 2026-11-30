import { randomUUID } from 'node:crypto';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { DATABASE, Database } from '../src/database/database';
import { seedProducts } from '../src/database/seed-data';
import { productsTable } from '../src/modules/products/infrastructure/persistence/product.schema';
import { StockRepository } from '../src/modules/stock/domain/stock.repository';
import { stockTable } from '../src/modules/stock/infrastructure/persistence/stock.schema';
import { aQuantity } from '../src/modules/stock/testing/quantity.helper';

const CONCURRENT_RESERVATIONS = 5;

describe('Stock (e2e)', () => {
  let app: NestExpressApplication;
  let database: Database;
  let stockRepository: StockRepository;
  // Its own product, so the reservations never change the seeded stock.
  const testProductId = randomUUID();

  const availableUnitsOfTestProduct = async (): Promise<number> => {
    const [row] = await database
      .select({ availableUnits: stockTable.availableUnits })
      .from(stockTable)
      .where(eq(stockTable.productId, testProductId));
    return row.availableUnits;
  };

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();

    database = app.get<Database>(DATABASE);
    stockRepository = app.get(StockRepository);

    await database.insert(productsTable).values({
      id: testProductId,
      name: 'E2E stock product',
      description: 'Created by stock.e2e-spec.ts',
      imageUrl: '/images/products/e2e.webp',
      priceInCents: 100,
      currency: 'COP',
    });
    await database.insert(stockTable).values({ productId: testProductId, availableUnits: 1 });
  });

  afterAll(async () => {
    await database.delete(stockTable).where(eq(stockTable.productId, testProductId));
    await database.delete(productsTable).where(eq(productsTable.id, testProductId));
    await app.close();
  });

  it('GET /api/v1/stock returns the stock of every seeded product', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/stock').expect(200);

    const body = response.body as { productId: string; availableUnits: number }[];
    for (const product of seedProducts) {
      expect(body).toContainEqual({
        productId: product.id,
        availableUnits: expect.any(Number) as number,
      });
    }
  });

  it('GET /api/v1/stock/:productId returns the stock of a seeded product', async () => {
    const product = seedProducts[0];

    const response = await request(app.getHttpServer())
      .get(`/api/v1/stock/${product.id}`)
      .expect(200);

    expect(response.body).toEqual({
      productId: product.id,
      availableUnits: product.availableUnits,
    });
  });

  it('GET /api/v1/stock/:productId returns 404 when the product has no stock', async () => {
    const missingId = '00000000-0000-4000-8000-000000000000';

    const response = await request(app.getHttpServer())
      .get(`/api/v1/stock/${missingId}`)
      .expect(404);

    expect(response.body.message).toBe(`Stock for product ${missingId} not found`);
  });

  it('GET /api/v1/stock/:productId returns 400 when the product id is not a UUID', async () => {
    await request(app.getHttpServer()).get('/api/v1/stock/not-a-uuid').expect(400);
  });

  it(`lets only one of ${CONCURRENT_RESERVATIONS} concurrent reservations take the last unit`, async () => {
    const reservations = await Promise.all(
      Array.from({ length: CONCURRENT_RESERVATIONS }, () =>
        stockRepository.reserve(testProductId, aQuantity(1)),
      ),
    );

    expect(reservations.filter((reserved) => reserved)).toHaveLength(1);
    expect(await availableUnitsOfTestProduct()).toBe(0);
  });

  it('returns false when reserving for a product without a stock row', async () => {
    const reserved = await stockRepository.reserve(randomUUID(), aQuantity(1));

    expect(reserved).toBe(false);
  });

  it('gives units back on release', async () => {
    const before = await stockRepository.findByProductId(testProductId);

    await stockRepository.release(testProductId, aQuantity(2));

    const after = await stockRepository.findByProductId(testProductId);
    expect(after?.availableUnits).toBe((before?.availableUnits ?? 0) + 2);
  });
});
