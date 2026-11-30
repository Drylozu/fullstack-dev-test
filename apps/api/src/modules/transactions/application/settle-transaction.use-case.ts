import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { andThen, andThenAsync, err, fromNullable, map, ok, Result } from '../../../shared/result';
import { DeliveryRepository } from '../../deliveries/domain/delivery.repository';
import { StockRepository } from '../../stock/domain/stock.repository';
import { FinalTransactionStatus, Transaction, transition } from '../domain/transaction';
import {
  invalidTransition,
  InvalidTransition,
  transactionNotFound,
  TransactionNotFound,
} from '../domain/transaction.errors';
import { TransactionRepository } from '../domain/transaction.repository';

@Injectable()
export class SettleTransactionUseCase {
  constructor(
    private readonly transactions: TransactionRepository,
    private readonly stock: StockRepository,
    private readonly deliveries: DeliveryRepository,
  ) {}

  async execute(
    transactionId: string,
    finalStatus: FinalTransactionStatus,
    gatewayTransactionId?: string,
  ): Promise<Result<Transaction, TransactionNotFound | InvalidTransition>> {
    const found = fromNullable(
      await this.transactions.findById(transactionId),
      transactionNotFound(transactionId),
    );
    const allowed = andThen(found, (transaction) =>
      map(transition(transaction, finalStatus), (status) => ({ transaction, status })),
    );

    return andThenAsync(allowed, ({ transaction, status }) =>
      this.settleOnce(transaction, status, gatewayTransactionId),
    );
  }

  // For callers that only need the latest state: losing the race to another settle is fine.
  async settleOrKeepCurrent(
    transactionId: string,
    finalStatus: FinalTransactionStatus,
    gatewayTransactionId?: string,
  ): Promise<Result<Transaction, TransactionNotFound>> {
    const settled = await this.execute(transactionId, finalStatus, gatewayTransactionId);
    if (settled.ok) {
      return settled;
    }
    if (settled.error.type === 'TRANSACTION_NOT_FOUND') {
      return err(settled.error);
    }

    return this.current(transactionId);
  }

  private async settleOnce(
    transaction: Transaction,
    status: FinalTransactionStatus,
    gatewayTransactionId: string | undefined,
  ): Promise<Result<Transaction, TransactionNotFound | InvalidTransition>> {
    const won = await this.transactions.settle(transaction.id, status, gatewayTransactionId);
    if (!won) {
      // Someone else settled it between the read above and this write, so the effects are theirs.
      const current = await this.current(transaction.id);
      return andThen(current, (latest) =>
        err(invalidTransition(transaction.id, latest.status, status)),
      );
    }

    await this.applyEffects(transaction, status);
    return this.current(transaction.id);
  }

  private async applyEffects(
    transaction: Transaction,
    status: FinalTransactionStatus,
  ): Promise<void> {
    if (status === 'APPROVED') {
      await this.deliveries.create({
        id: randomUUID(),
        transactionId: transaction.id,
        productId: transaction.productId,
        customerId: transaction.customerId,
        recipient: transaction.deliveryAddress,
        status: 'PENDING_DISPATCH',
      });
      return;
    }

    await this.stock.release(transaction.productId, transaction.quantity);
  }

  private async current(transactionId: string): Promise<Result<Transaction, TransactionNotFound>> {
    const transaction = await this.transactions.findById(transactionId);
    return transaction ? ok(transaction) : err(transactionNotFound(transactionId));
  }
}
