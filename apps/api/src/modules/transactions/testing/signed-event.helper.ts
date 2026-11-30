import { eventChecksum } from '../infrastructure/payment-gateway/event-checksum';
import { TransactionStatus } from '../domain/transaction';

export const TEST_EVENTS_SECRET = 'test_events_secret';

type SignedTransactionEventOptions = Readonly<{
  reference: string;
  gatewayTransactionId?: string;
  status: TransactionStatus;
  amountInCents?: number;
  secret?: string;
}>;

// Builds a webhook body the way the payment gateway signs it.
export function aSignedTransactionEvent({
  reference,
  gatewayTransactionId = '15113-1732978800-12345',
  status,
  amountInCents = 16_300_000,
  secret = TEST_EVENTS_SECRET,
}: SignedTransactionEventOptions) {
  const unsigned = {
    event: 'transaction.updated',
    data: {
      transaction: { id: gatewayTransactionId, reference, status, amount_in_cents: amountInCents },
    },
    signature: {
      properties: ['transaction.id', 'transaction.status', 'transaction.amount_in_cents'],
      checksum: '',
    },
    timestamp: 1_732_978_800,
    sent_at: '2026-11-30T15:00:00.000Z',
  };

  return {
    ...unsigned,
    signature: { ...unsigned.signature, checksum: eventChecksum(unsigned, secret) ?? '' },
  };
}
