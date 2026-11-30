import { UnauthorizedException } from '@nestjs/common';
import { PaymentEventsController } from '../infrastructure/http/payment-events.controller';
import { aCheckoutHarness } from './checkout.harness';
import { aSignedTransactionEvent } from './signed-event.helper';
import { aTransaction } from './transaction.builder';

describe('PaymentEventsController', () => {
  it('should acknowledge a validly signed event', async () => {
    const transaction = aTransaction();
    const harness = aCheckoutHarness({ transactions: [transaction] });
    const controller = new PaymentEventsController(harness.handlePaymentEvent);

    await controller.receive(
      aSignedTransactionEvent({ reference: transaction.reference, status: 'APPROVED' }),
    );

    expect(await harness.transactionRepository.findById(transaction.id)).toMatchObject({
      status: 'APPROVED',
    });
  });

  it('should answer 401 INVALID_EVENT_SIGNATURE for a wrong checksum', async () => {
    const controller = new PaymentEventsController(aCheckoutHarness().handlePaymentEvent);

    const receive = controller.receive(
      aSignedTransactionEvent({ reference: 'ORBY-1', status: 'APPROVED', secret: 'wrong' }),
    );

    await expect(receive).rejects.toThrow(UnauthorizedException);
    await expect(receive).rejects.toMatchObject({ response: { code: 'INVALID_EVENT_SIGNATURE' } });
  });
});
