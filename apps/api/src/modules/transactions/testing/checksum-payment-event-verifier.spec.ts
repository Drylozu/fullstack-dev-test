import { err, ok } from '../../../shared/result';
import { invalidEventSignature } from '../domain/transaction.errors';
import { ChecksumPaymentEventVerifier } from '../infrastructure/payment-gateway/checksum-payment-event-verifier';
import { eventChecksum } from '../infrastructure/payment-gateway/event-checksum';
import { aSignedTransactionEvent, TEST_EVENTS_SECRET } from './signed-event.helper';

const verifier = new ChecksumPaymentEventVerifier(TEST_EVENTS_SECRET);

const signed = (
  event: Omit<Parameters<typeof eventChecksum>[0], 'signature'> & { event: string },
) => {
  const properties = ['transaction.id'];
  const unsigned = { ...event, signature: { properties, checksum: '' } };
  return {
    ...unsigned,
    signature: { properties, checksum: eventChecksum(unsigned, TEST_EVENTS_SECRET) ?? '' },
  };
};

describe('ChecksumPaymentEventVerifier', () => {
  it('should read a signed transaction event', () => {
    const event = aSignedTransactionEvent({
      reference: 'ORBY-1',
      gatewayTransactionId: 'gw-1',
      status: 'DECLINED',
    });

    expect(verifier.verify(event)).toEqual(
      ok({
        type: 'TRANSACTION_UPDATED',
        reference: 'ORBY-1',
        gatewayTransactionId: 'gw-1',
        status: 'DECLINED',
      }),
    );
  });

  it.each([null, 'text', {}, { event: 'transaction.updated', data: {}, timestamp: 1 }])(
    'should reject a body it cannot check: %p',
    (payload) => {
      expect(verifier.verify(payload)).toEqual(err(invalidEventSignature()));
    },
  );

  it('should reject a wrong checksum', () => {
    const event = aSignedTransactionEvent({ reference: 'ORBY-1', status: 'APPROVED' });

    expect(
      verifier.verify({ ...event, signature: { ...event.signature, checksum: '0'.repeat(64) } }),
    ).toEqual(err(invalidEventSignature()));
  });

  it('should accept but not act on a signed event of another kind', () => {
    const event = signed({
      event: 'card_token.updated',
      data: { transaction: { id: 'gw-1' } },
      timestamp: 1,
    });

    expect(verifier.verify(event)).toEqual(
      ok({ type: 'UNSUPPORTED_EVENT', name: 'card_token.updated' }),
    );
  });

  it('should accept but not act on a signed transaction event with an unknown status', () => {
    const event = signed({
      event: 'transaction.updated',
      data: { transaction: { id: 'gw-1', reference: 'ORBY-1', status: 'REFUNDED' } },
      timestamp: 1,
    });

    expect(verifier.verify(event)).toEqual(
      ok({ type: 'UNSUPPORTED_EVENT', name: 'transaction.updated' }),
    );
  });
});
