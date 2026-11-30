import { Injectable } from '@nestjs/common';
import { andThenAsync, fromNullable, ok, Result } from '../../../shared/result';
import { PaymentGateway } from '../domain/payment-gateway';
import { isFinalStatus, Transaction } from '../domain/transaction';
import { transactionNotFound, TransactionNotFound } from '../domain/transaction.errors';
import { TransactionRepository } from '../domain/transaction.repository';
import { SettleTransactionUseCase } from './settle-transaction.use-case';

@Injectable()
export class GetTransactionUseCase {
  constructor(
    private readonly transactions: TransactionRepository,
    private readonly paymentGateway: PaymentGateway,
    private readonly settleTransaction: SettleTransactionUseCase,
  ) {}

  async execute(transactionId: string): Promise<Result<Transaction, TransactionNotFound>> {
    const found = fromNullable(
      await this.transactions.findById(transactionId),
      transactionNotFound(transactionId),
    );

    return andThenAsync(found, (transaction) => this.refresh(transaction));
  }

  private async refresh(
    transaction: Transaction,
  ): Promise<Result<Transaction, TransactionNotFound>> {
    if (transaction.status !== 'PENDING' || transaction.gatewayTransactionId === null) {
      return ok(transaction);
    }

    const gatewayStatus = await this.paymentGateway.findStatus(transaction.gatewayTransactionId);
    // A gateway that doesn't answer isn't the client's error: it stays PENDING and they poll again.
    if (!gatewayStatus.ok || !isFinalStatus(gatewayStatus.value)) {
      return ok(transaction);
    }

    return this.settleTransaction.settleOrKeepCurrent(
      transaction.id,
      gatewayStatus.value,
      transaction.gatewayTransactionId,
    );
  }
}
