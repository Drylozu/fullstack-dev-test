import { FinalTransactionStatus, Transaction } from '../../domain/transaction';
import { TransactionRepository } from '../../domain/transaction.repository';

export class InMemoryTransactionRepository extends TransactionRepository {
  private readonly transactionsById: Map<string, Transaction>;

  constructor(transactions: readonly Transaction[] = []) {
    super();
    this.transactionsById = new Map(
      transactions.map((transaction) => [transaction.id, transaction]),
    );
  }

  async save(transaction: Transaction): Promise<void> {
    this.transactionsById.set(transaction.id, transaction);
  }

  async findById(id: string): Promise<Transaction | null> {
    return this.transactionsById.get(id) ?? null;
  }

  async findByReference(reference: string): Promise<Transaction | null> {
    return this.all().find((transaction) => transaction.reference === reference) ?? null;
  }

  async attachGatewayTransactionId(id: string, gatewayTransactionId: string): Promise<void> {
    this.update(id, { gatewayTransactionId });
  }

  async settle(
    id: string,
    status: FinalTransactionStatus,
    gatewayTransactionId?: string,
  ): Promise<boolean> {
    // Check and write run with no await in between, which makes them atomic in one event loop.
    const transaction = this.transactionsById.get(id);
    if (transaction?.status !== 'PENDING') {
      return false;
    }

    this.update(id, {
      status,
      gatewayTransactionId: gatewayTransactionId ?? transaction.gatewayTransactionId,
    });
    return true;
  }

  all(): Transaction[] {
    return [...this.transactionsById.values()];
  }

  private update(id: string, changes: Partial<Transaction>): void {
    const transaction = this.transactionsById.get(id);
    if (transaction) {
      this.transactionsById.set(id, { ...transaction, ...changes, updatedAt: new Date() });
    }
  }
}
