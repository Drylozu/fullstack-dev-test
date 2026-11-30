import { err } from '../../../shared/result';
import { productNotFound } from '../../products/domain/product.errors';
import { aProduct } from '../../products/testing/product.builder';
import { invalidQuantity, outOfStock } from '../../stock/domain/stock.errors';
import { aStock } from '../../stock/testing/stock.builder';
import { Transaction } from '../domain/transaction';
import { FAKE_CARD_TOKENS } from '../infrastructure/payment-gateway/fake-payment-gateway';
import { aCheckoutHarness } from './checkout.harness';
import { aCreateTransactionInput } from './transaction.builder';

const product = aProduct({ priceInCents: 15_000_000 });

const createdTransaction = (result: { ok: boolean; value?: Transaction }): Transaction => {
  if (!result.ok || !result.value) {
    throw new Error('Expected the transaction to be created');
  }
  return result.value;
};

describe('CreateTransactionUseCase', () => {
  describe('when the payment gateway approves the charge', () => {
    it('should approve the transaction, keep the units taken and create the delivery', async () => {
      const harness = aCheckoutHarness({
        products: [product],
        stock: [aStock({ availableUnits: 3 })],
      });

      const transaction = createdTransaction(
        await harness.createTransaction.execute(aCreateTransactionInput({ quantity: 2 })),
      );

      expect(transaction).toMatchObject({
        status: 'APPROVED',
        reference: `ORBY-${transaction.id}`,
        productId: product.id,
        productName: product.name,
        quantity: 2,
        productAmountInCents: 30_000_000,
        baseFeeInCents: 300_000,
        deliveryFeeInCents: 1_000_000,
        totalInCents: 31_300_000,
        cardBrand: 'visa',
        cardLastFour: '4242',
        deliveryAddress: {
          fullName: 'Ana Gómez',
          phone: '3001234567',
          address: 'Calle 10 # 20-30',
          city: 'Medellín',
          department: 'Antioquia',
        },
      });
      expect(transaction.gatewayTransactionId).toEqual(expect.any(String));
      expect(await harness.availableUnits()).toBe(1);
      expect(await harness.deliveryRepository.findByTransactionId(transaction.id)).toMatchObject({
        productId: product.id,
        customerId: transaction.customerId,
        recipient: transaction.deliveryAddress,
        status: 'PENDING_DISPATCH',
      });
    });

    it('should charge the total with the reference, the customer email and the tokens', async () => {
      const harness = aCheckoutHarness({ products: [product] });

      const transaction = createdTransaction(
        await harness.createTransaction.execute(
          aCreateTransactionInput({ payment: { installments: 12 } }),
        ),
      );

      expect(harness.paymentGateway.charges).toEqual([
        {
          reference: transaction.reference,
          amountInCents: 16_300_000,
          currency: 'COP',
          customerEmail: 'ana@example.com',
          cardToken: FAKE_CARD_TOKENS.approved,
          installments: 12,
          acceptanceToken: 'acceptance-token',
          acceptPersonalAuth: 'personal-auth-token',
        },
      ]);
    });

    it('should upsert the customer by email', async () => {
      const harness = aCheckoutHarness({ products: [product] });

      const first = createdTransaction(
        await harness.createTransaction.execute(aCreateTransactionInput()),
      );
      const second = createdTransaction(
        await harness.createTransaction.execute(
          aCreateTransactionInput({
            customer: {
              fullName: 'Ana María Gómez',
              email: 'ana@example.com',
              phone: '3109876543',
            },
          }),
        ),
      );

      expect(second.customerId).toBe(first.customerId);
      expect(await harness.customerRepository.findByEmail('ana@example.com')).toEqual({
        id: first.customerId,
        fullName: 'Ana María Gómez',
        email: 'ana@example.com',
        phone: '3109876543',
      });
    });
  });

  it('should decline the transaction and give the units back when the card is declined', async () => {
    const harness = aCheckoutHarness({
      products: [product],
      stock: [aStock({ availableUnits: 3 })],
    });

    const transaction = createdTransaction(
      await harness.createTransaction.execute(
        aCreateTransactionInput({ payment: { cardToken: FAKE_CARD_TOKENS.declined } }),
      ),
    );

    expect(transaction.status).toBe('DECLINED');
    expect(await harness.availableUnits()).toBe(3);
    expect(harness.deliveryRepository.all()).toEqual([]);
  });

  it('should end in ERROR and give the units back when the payment gateway rejects the charge', async () => {
    const harness = aCheckoutHarness({
      products: [product],
      stock: [aStock({ availableUnits: 3 })],
    });

    const transaction = createdTransaction(
      await harness.createTransaction.execute(
        aCreateTransactionInput({ payment: { cardToken: FAKE_CARD_TOKENS.rejected } }),
      ),
    );

    expect(transaction.status).toBe('ERROR');
    expect(transaction.gatewayTransactionId).toBeNull();
    expect(await harness.availableUnits()).toBe(3);
  });

  it('should stay PENDING with the gateway id when the payment gateway has not decided', async () => {
    const harness = aCheckoutHarness({
      products: [product],
      stock: [aStock({ availableUnits: 3 })],
    });

    const transaction = createdTransaction(
      await harness.createTransaction.execute(
        aCreateTransactionInput({ payment: { cardToken: FAKE_CARD_TOKENS.pending } }),
      ),
    );

    expect(transaction.status).toBe('PENDING');
    expect(transaction.gatewayTransactionId).toEqual(expect.any(String));
    expect(await harness.transactionRepository.findById(transaction.id)).toEqual(
      expect.objectContaining({
        status: 'PENDING',
        gatewayTransactionId: transaction.gatewayTransactionId,
      }),
    );
    expect(await harness.availableUnits()).toBe(2);
  });

  it('should not charge when there are not enough units', async () => {
    const harness = aCheckoutHarness({
      products: [product],
      stock: [aStock({ availableUnits: 1 })],
    });

    const result = await harness.createTransaction.execute(
      aCreateTransactionInput({ quantity: 2 }),
    );

    expect(result).toEqual(err(outOfStock(product.id)));
    expect(harness.paymentGateway.charges).toEqual([]);
    expect(harness.transactionRepository.all()).toEqual([]);
    expect(await harness.availableUnits()).toBe(1);
  });

  it('should fail without reserving or charging when the product does not exist', async () => {
    const harness = aCheckoutHarness({ products: [] });
    const missingId = 'a3f1c0de-0000-4000-8000-00000000dead';

    const result = await harness.createTransaction.execute(
      aCreateTransactionInput({ productId: missingId }),
    );

    expect(result).toEqual(err(productNotFound(missingId)));
    expect(harness.paymentGateway.charges).toEqual([]);
    expect(await harness.availableUnits()).toBe(10);
  });

  it('should reject a quantity out of range', async () => {
    const harness = aCheckoutHarness({ products: [product] });

    const result = await harness.createTransaction.execute(
      aCreateTransactionInput({ quantity: 6 }),
    );

    expect(result).toEqual(err(invalidQuantity(product.id, 6)));
  });

  describe('compensation', () => {
    it('should give the units back when saving the transaction fails', async () => {
      const harness = aCheckoutHarness({
        products: [product],
        stock: [aStock({ availableUnits: 3 })],
      });
      jest.spyOn(harness.transactionRepository, 'save').mockRejectedValue(new Error('db down'));

      const create = harness.createTransaction.execute(aCreateTransactionInput());

      await expect(create).rejects.toThrow('db down');
      expect(await harness.availableUnits()).toBe(3);
      expect(harness.paymentGateway.charges).toEqual([]);
    });

    it('should settle as ERROR and give the units back when the charge throws', async () => {
      const harness = aCheckoutHarness({
        products: [product],
        stock: [aStock({ availableUnits: 3 })],
      });
      jest.spyOn(harness.paymentGateway, 'charge').mockRejectedValue(new Error('bug'));

      const create = harness.createTransaction.execute(aCreateTransactionInput());

      await expect(create).rejects.toThrow('bug');
      expect(harness.transactionRepository.all()).toEqual([
        expect.objectContaining({ status: 'ERROR' }),
      ]);
      expect(await harness.availableUnits()).toBe(3);
    });

    it('should keep the units once the payment gateway has the charge', async () => {
      const harness = aCheckoutHarness({
        products: [product],
        stock: [aStock({ availableUnits: 3 })],
      });
      jest
        .spyOn(harness.transactionRepository, 'attachGatewayTransactionId')
        .mockRejectedValue(new Error('db down'));

      const create = harness.createTransaction.execute(aCreateTransactionInput());

      await expect(create).rejects.toThrow('db down');
      expect(harness.transactionRepository.all()).toEqual([
        expect.objectContaining({ status: 'PENDING' }),
      ]);
      expect(await harness.availableUnits()).toBe(2);
    });
  });
});
