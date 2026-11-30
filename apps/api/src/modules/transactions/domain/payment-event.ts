import { Result } from '../../../shared/result';
import { TransactionStatus } from './transaction';
import { InvalidEventSignature } from './transaction.errors';

export type PaymentEvent =
  | Readonly<{
      type: 'TRANSACTION_UPDATED';
      reference: string;
      gatewayTransactionId: string;
      status: TransactionStatus;
    }>
  // Signed by the payment gateway but not about a transaction, so the store has nothing to do.
  | Readonly<{ type: 'UNSUPPORTED_EVENT'; name: string }>;

export abstract class PaymentEventVerifier {
  // Reads a raw webhook body. Anything whose signature can't be checked is rejected.
  abstract verify(payload: unknown): Result<PaymentEvent, InvalidEventSignature>;
}
