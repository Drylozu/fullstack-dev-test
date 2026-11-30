import { err } from '../../../shared/result';
import { aStock } from '../../stock/testing/stock.builder';
import { aQuantity } from '../../stock/testing/quantity.helper';
import { invalidTransition, transactionNotFound } from '../domain/transaction.errors';
import { aCheckoutHarness } from './checkout.harness';
import { aTransaction } from './transaction.builder';

describe('SettleTransactionUseCase', () => {
  it('should approve a PENDING transaction and create its delivery', async () => {
    const transaction = aTransaction();
    const harness = aCheckoutHarness({ transactions: [transaction] });

    const result = await harness.settleTransaction.execute(transaction.id, 'APPROVED', 'gw-1');

    expect(result).toEqual({
      ok: true,
      value: expect.objectContaining({ status: 'APPROVED', gatewayTransactionId: 'gw-1' }),
    });
    expect(harness.deliveryRepository.all()).toEqual([
      {
        id: expect.any(String),
        transactionId: transaction.id,
        productId: transaction.productId,
        customerId: transaction.customerId,
        recipient: transaction.deliveryAddress,
        status: 'PENDING_DISPATCH',
      },
    ]);
  });

  it.each(['DECLINED', 'VOIDED', 'ERROR'] as const)(
    'should give the units back when the transaction ends %s',
    async (status) => {
      const transaction = aTransaction({ quantity: aQuantity(2) });
      const harness = aCheckoutHarness({
        stock: [aStock({ availableUnits: 3 })],
        transactions: [transaction],
      });

      await harness.settleTransaction.execute(transaction.id, status);

      expect(await harness.availableUnits()).toBe(5);
      expect(harness.deliveryRepository.all()).toEqual([]);
    },
  );

  it('should run the effects once when settled twice in a row', async () => {
    const transaction = aTransaction();
    const harness = aCheckoutHarness({
      stock: [aStock({ availableUnits: 3 })],
      transactions: [transaction],
    });

    await harness.settleTransaction.execute(transaction.id, 'DECLINED');
    const second = await harness.settleTransaction.execute(transaction.id, 'DECLINED');

    expect(second).toEqual(err(invalidTransition(transaction.id, 'DECLINED', 'DECLINED')));
    expect(await harness.availableUnits()).toBe(4);
  });

  it('should create a single delivery when approved twice in a row', async () => {
    const transaction = aTransaction();
    const harness = aCheckoutHarness({ transactions: [transaction] });

    await harness.settleTransaction.execute(transaction.id, 'APPROVED');
    await harness.settleTransaction.execute(transaction.id, 'APPROVED');

    expect(harness.deliveryRepository.all()).toHaveLength(1);
  });

  it('should run the effects once when settles race each other', async () => {
    const transaction = aTransaction();
    const harness = aCheckoutHarness({
      stock: [aStock({ availableUnits: 3 })],
      transactions: [transaction],
    });

    const results = await Promise.all([
      harness.settleTransaction.execute(transaction.id, 'DECLINED'),
      harness.settleTransaction.execute(transaction.id, 'ERROR'),
      harness.settleTransaction.execute(transaction.id, 'VOIDED'),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(await harness.availableUnits()).toBe(4);
  });

  it('should report who won when another settle got in between the read and the write', async () => {
    const transaction = aTransaction();
    const harness = aCheckoutHarness({ transactions: [transaction] });
    const settle = harness.transactionRepository.settle.bind(harness.transactionRepository);
    jest.spyOn(harness.transactionRepository, 'settle').mockImplementationOnce(async (id) => {
      await settle(id, 'DECLINED');
      return false;
    });

    const result = await harness.settleTransaction.execute(transaction.id, 'APPROVED');

    expect(result).toEqual(err(invalidTransition(transaction.id, 'DECLINED', 'APPROVED')));
    expect(harness.deliveryRepository.all()).toEqual([]);
  });

  it('should fail when the transaction does not exist', async () => {
    const harness = aCheckoutHarness();

    const result = await harness.settleTransaction.execute('missing', 'APPROVED');

    expect(result).toEqual(err(transactionNotFound('missing')));
  });

  describe('settleOrKeepCurrent', () => {
    it('should return the transaction as it is when it was already final', async () => {
      const transaction = aTransaction({ status: 'APPROVED' });
      const harness = aCheckoutHarness({ transactions: [transaction] });

      const result = await harness.settleTransaction.settleOrKeepCurrent(transaction.id, 'ERROR');

      expect(result).toEqual({ ok: true, value: transaction });
    });

    it('should fail when the transaction does not exist', async () => {
      const harness = aCheckoutHarness();

      const result = await harness.settleTransaction.settleOrKeepCurrent('missing', 'ERROR');

      expect(result).toEqual(err(transactionNotFound('missing')));
    });
  });
});
