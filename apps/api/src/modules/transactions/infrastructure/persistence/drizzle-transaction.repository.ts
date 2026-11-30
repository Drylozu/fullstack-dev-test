import { Inject, Injectable } from '@nestjs/common';
import { and, eq, sql } from 'drizzle-orm';
import { DATABASE } from '../../../../database/database';
import type { Database } from '../../../../database/database';
import { FinalTransactionStatus, Transaction } from '../../domain/transaction';
import { TransactionRepository } from '../../domain/transaction.repository';
import { toTransaction, toTransactionRow } from './transaction.mapper';
import { transactionsTable } from './transaction.schema';

@Injectable()
export class DrizzleTransactionRepository extends TransactionRepository {
  constructor(@Inject(DATABASE) private readonly database: Database) {
    super();
  }

  async save(transaction: Transaction): Promise<void> {
    await this.database.insert(transactionsTable).values(toTransactionRow(transaction));
  }

  async findById(id: string): Promise<Transaction | null> {
    const [row] = await this.database
      .select()
      .from(transactionsTable)
      .where(eq(transactionsTable.id, id))
      .limit(1);
    return row ? toTransaction(row) : null;
  }

  async findByReference(reference: string): Promise<Transaction | null> {
    const [row] = await this.database
      .select()
      .from(transactionsTable)
      .where(eq(transactionsTable.reference, reference))
      .limit(1);
    return row ? toTransaction(row) : null;
  }

  async attachGatewayTransactionId(id: string, gatewayTransactionId: string): Promise<void> {
    await this.database
      .update(transactionsTable)
      .set({ gatewayTransactionId, updatedAt: sql`now()` })
      .where(eq(transactionsTable.id, id));
  }

  async settle(
    id: string,
    status: FinalTransactionStatus,
    gatewayTransactionId?: string,
  ): Promise<boolean> {
    // The PENDING check lives in the WHERE, so of two concurrent settles only one changes the row.
    const settledRows = await this.database
      .update(transactionsTable)
      .set({
        status,
        ...(gatewayTransactionId === undefined ? {} : { gatewayTransactionId }),
        updatedAt: sql`now()`,
      })
      .where(and(eq(transactionsTable.id, id), eq(transactionsTable.status, 'PENDING')))
      .returning({ id: transactionsTable.id });
    return settledRows.length > 0;
  }
}
