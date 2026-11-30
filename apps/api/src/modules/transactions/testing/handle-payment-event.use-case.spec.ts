import { err, ok } from '../../../shared/result';
import { aStock } from '../../stock/testing/stock.builder';
import { invalidEventSignature } from '../domain/transaction.errors';
import { aCheckoutHarness } from './checkout.harness';
import { aSignedTransactionEvent } from './signed-event.helper';
import { aTransaction } from './transaction.builder';

describe('HandlePaymentEventUseCase', () => {
  it('should settle the transaction of a validly signed event', async () => {
    const transaction = aTransaction();
    const harness = aCheckoutHarness({ transactions: [transaction] });
    const event = aSignedTransactionEvent({
      reference: transaction.reference,
      gatewayTransactionId: 'gw-42',
      status: 'APPROVED',
    });

    const result = await harness.handlePaymentEvent.execute(event);

    expect(result).toEqual(ok('SETTLED'));
    expect(await harness.transactionRepository.findById(transaction.id)).toMatchObject({
      status: 'APPROVED',
      gatewayTransactionId: 'gw-42',
    });
    expect(harness.deliveryRepository.all()).toHaveLength(1);
  });

  it('should acknowledge a repeated event without running the effects again', async () => {
    const transaction = aTransaction();
    const harness = aCheckoutHarness({
      stock: [aStock({ availableUnits: 3 })],
      transactions: [transaction],
    });
    const event = aSignedTransactionEvent({ reference: transaction.reference, status: 'DECLINED' });

    await harness.handlePaymentEvent.execute(event);
    const repeated = await harness.handlePaymentEvent.execute(event);

    expect(repeated).toEqual(ok('ALREADY_SETTLED'));
    expect(await harness.availableUnits()).toBe(4);
  });

  it('should reject an event signed with another secret', async () => {
    const transaction = aTransaction();
    const harness = aCheckoutHarness({ transactions: [transaction] });
    const forged = aSignedTransactionEvent({
      reference: transaction.reference,
      status: 'APPROVED',
      secret: 'not-the-events-secret',
    });

    const result = await harness.handlePaymentEvent.execute(forged);

    expect(result).toEqual(err(invalidEventSignature()));
    expect(await harness.transactionRepository.findById(transaction.id)).toMatchObject({
      status: 'PENDING',
    });
  });

  it('should reject an event whose data changed after it was signed', async () => {
    const transaction = aTransaction();
    const harness = aCheckoutHarness({ transactions: [transaction] });
    const event = aSignedTransactionEvent({ reference: transaction.reference, status: 'DECLINED' });
    const tampered = {
      ...event,
      data: { transaction: { ...event.data.transaction, status: 'APPROVED' } },
    };

    expect(await harness.handlePaymentEvent.execute(tampered)).toEqual(
      err(invalidEventSignature()),
    );
  });

  it('should ignore a valid event for an unknown reference', async () => {
    const harness = aCheckoutHarness();
    const event = aSignedTransactionEvent({ reference: 'ORBY-unknown', status: 'APPROVED' });

    expect(await harness.handlePaymentEvent.execute(event)).toEqual(ok('IGNORED'));
  });

  it('should ignore a valid event that is still PENDING', async () => {
    const transaction = aTransaction();
    const harness = aCheckoutHarness({ transactions: [transaction] });
    const event = aSignedTransactionEvent({ reference: transaction.reference, status: 'PENDING' });

    expect(await harness.handlePaymentEvent.execute(event)).toEqual(ok('IGNORED'));
  });
});
