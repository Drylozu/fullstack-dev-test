import { FinalTransactionStatus, Transaction } from './transaction';

export abstract class TransactionRepository {
  abstract save(transaction: Transaction): Promise<void>;
  abstract findById(id: string): Promise<Transaction | null>;
  abstract findByReference(reference: string): Promise<Transaction | null>;
  abstract attachGatewayTransactionId(id: string, gatewayTransactionId: string): Promise<void>;
  // Atomic: changes the status only while it is still PENDING. True only for the caller that
  // changed it, so a poll and a webhook settling at once never both run the effects.
  abstract settle(
    id: string,
    status: FinalTransactionStatus,
    gatewayTransactionId?: string,
  ): Promise<boolean>;
}
