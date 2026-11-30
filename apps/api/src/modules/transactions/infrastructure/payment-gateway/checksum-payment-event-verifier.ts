import { z } from 'zod';
import { err, ok, Result } from '../../../../shared/result';
import { PaymentEvent, PaymentEventVerifier } from '../../domain/payment-event';
import { TRANSACTION_STATUSES } from '../../domain/transaction';
import { invalidEventSignature, InvalidEventSignature } from '../../domain/transaction.errors';
import { hasValidChecksum } from './event-checksum';

const TRANSACTION_UPDATED = 'transaction.updated';

const gatewayEventSchema = z.object({
  event: z.string(),
  data: z.record(z.string(), z.unknown()),
  signature: z.object({
    properties: z.array(z.string()).min(1),
    checksum: z.string(),
  }),
  timestamp: z.number().int(),
});

const gatewayTransactionEventDataSchema = z.object({
  transaction: z.object({
    id: z.string().min(1),
    reference: z.string().min(1),
    status: z.enum(TRANSACTION_STATUSES),
  }),
});

export class ChecksumPaymentEventVerifier extends PaymentEventVerifier {
  constructor(private readonly eventsSecret: string) {
    super();
  }

  verify(payload: unknown): Result<PaymentEvent, InvalidEventSignature> {
    const event = gatewayEventSchema.safeParse(payload);
    if (!event.success || !hasValidChecksum(event.data, this.eventsSecret)) {
      return err(invalidEventSignature());
    }

    const transactionData = gatewayTransactionEventDataSchema.safeParse(event.data.data);
    if (event.data.event !== TRANSACTION_UPDATED || !transactionData.success) {
      return ok({ type: 'UNSUPPORTED_EVENT', name: event.data.event });
    }

    const { id, reference, status } = transactionData.data.transaction;
    return ok({ type: 'TRANSACTION_UPDATED', reference, gatewayTransactionId: id, status });
  }
}
