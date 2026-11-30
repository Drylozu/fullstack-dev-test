import { err, ok } from '../../../shared/result';
import { aStock } from '../../stock/testing/stock.builder';
import { transactionNotFound } from '../domain/transaction.errors';
import { FAKE_CARD_TOKENS } from '../infrastructure/payment-gateway/fake-payment-gateway';
import { aCheckoutHarness, CheckoutHarness } from './checkout.harness';
import { aCreateTransactionInput } from './transaction.builder';

const aPendingTransaction = async (harness: CheckoutHarness) => {
  const created = await harness.createTransaction.execute(
    aCreateTransactionInput({ payment: { cardToken: FAKE_CARD_TOKENS.pending } }),
  );
  if (!created.ok || created.value.gatewayTransactionId === null) {
    throw new Error('Expected a PENDING transaction with a gateway id');
  }
  return { ...created.value, gatewayTransactionId: created.value.gatewayTransactionId };
};

describe('GetTransactionUseCase', () => {
  it('should settle a PENDING transaction the payment gateway already approved', async () => {
    const harness = aCheckoutHarness();
    const pending = await aPendingTransaction(harness);

    const result = await harness.getTransaction.execute(pending.id);

    expect(result).toEqual(ok(expect.objectContaining({ id: pending.id, status: 'APPROVED' })));
    expect(await harness.deliveryRepository.findByTransactionId(pending.id)).not.toBeNull();
  });

  it('should settle a PENDING transaction the payment gateway declined and give the units back', async () => {
    const harness = aCheckoutHarness({ stock: [aStock({ availableUnits: 3 })] });
    const pending = await aPendingTransaction(harness);
    harness.paymentGateway.completeLater(pending.gatewayTransactionId, 'DECLINED');

    const result = await harness.getTransaction.execute(pending.id);

    expect(result).toEqual(ok(expect.objectContaining({ status: 'DECLINED' })));
    expect(await harness.availableUnits()).toBe(3);
  });

  it('should keep it PENDING while the payment gateway has not decided', async () => {
    const harness = aCheckoutHarness();
    const pending = await aPendingTransaction(harness);
    harness.paymentGateway.completeLater(pending.gatewayTransactionId, 'PENDING');

    const result = await harness.getTransaction.execute(pending.id);

    expect(result).toEqual(ok(expect.objectContaining({ status: 'PENDING' })));
  });

  it('should return the transaction as it is when the payment gateway does not answer', async () => {
    const harness = aCheckoutHarness();
    const pending = await aPendingTransaction(harness);
    harness.paymentGateway.goOffline();

    const result = await harness.getTransaction.execute(pending.id);

    expect(result).toEqual(ok(expect.objectContaining({ id: pending.id, status: 'PENDING' })));
  });

  it('should not ask the payment gateway about a final transaction', async () => {
    const harness = aCheckoutHarness();
    const created = await harness.createTransaction.execute(aCreateTransactionInput());
    const findStatus = jest.spyOn(harness.paymentGateway, 'findStatus');
    if (!created.ok) throw new Error('Expected the transaction to be created');

    const result = await harness.getTransaction.execute(created.value.id);

    expect(result).toEqual(ok(expect.objectContaining({ status: 'APPROVED' })));
    expect(findStatus).not.toHaveBeenCalled();
  });

  it('should fail when the transaction does not exist', async () => {
    const harness = aCheckoutHarness();

    expect(await harness.getTransaction.execute('missing')).toEqual(
      err(transactionNotFound('missing')),
    );
  });
});
