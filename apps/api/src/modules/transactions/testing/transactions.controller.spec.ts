import { ConflictException, NotFoundException } from '@nestjs/common';
import { aStock } from '../../stock/testing/stock.builder';
import { TransactionsController } from '../infrastructure/http/transactions.controller';
import { aCheckoutHarness } from './checkout.harness';
import { aCreateTransactionInput } from './transaction.builder';

const aControllerWith = (availableUnits = 10) => {
  const harness = aCheckoutHarness({ stock: [aStock({ availableUnits })] });
  return new TransactionsController(harness.createTransaction, harness.getTransaction);
};

describe('TransactionsController', () => {
  describe('create', () => {
    it('should answer the transaction without personal or gateway data', async () => {
      const controller = aControllerWith();

      const response = await controller.create(aCreateTransactionInput());

      expect(response).toEqual({
        id: expect.any(String),
        reference: `ORBY-${response.id}`,
        status: 'APPROVED',
        productId: '0f8c3a52-5d0e-4b8a-9a3e-1f2bcccd4e10',
        productName: 'Test product',
        quantity: 1,
        productAmountInCents: 15_000_000,
        baseFeeInCents: 300_000,
        deliveryFeeInCents: 1_000_000,
        totalInCents: 16_300_000,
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
        createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
      });
      const serialized = JSON.stringify(response);
      expect(serialized).not.toContain('ana@example.com');
      expect(serialized).not.toContain('3001234567');
      expect(serialized).not.toContain('tok_fake');
      expect(serialized).not.toContain('fake-');
    });

    it('should answer 409 OUT_OF_STOCK when there are not enough units', async () => {
      const controller = aControllerWith(0);

      const create = controller.create(aCreateTransactionInput());

      await expect(create).rejects.toThrow(ConflictException);
      await expect(create).rejects.toMatchObject({ response: { code: 'OUT_OF_STOCK' } });
    });
  });

  describe('findOne', () => {
    it('should answer the transaction', async () => {
      const controller = aControllerWith();
      const created = await controller.create(aCreateTransactionInput());

      expect(await controller.findOne(created.id)).toEqual(created);
    });

    it('should answer 404 TRANSACTION_NOT_FOUND for an unknown id', async () => {
      const controller = aControllerWith();
      const missingId = 'a3f1c0de-0000-4000-8000-00000000dead';

      const findMissing = controller.findOne(missingId);

      await expect(findMissing).rejects.toThrow(NotFoundException);
      await expect(findMissing).rejects.toMatchObject({
        response: {
          code: 'TRANSACTION_NOT_FOUND',
          message: `Transaction ${missingId} not found`,
        },
      });
    });
  });
});
