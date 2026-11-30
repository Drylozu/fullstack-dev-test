import { Injectable } from '@nestjs/common';
import { andThenAsync, ok, Result } from '../../../shared/result';
import { PaymentEvent, PaymentEventVerifier } from '../domain/payment-event';
import { isFinalStatus } from '../domain/transaction';
import { InvalidEventSignature } from '../domain/transaction.errors';
import { TransactionRepository } from '../domain/transaction.repository';
import { SettleTransactionUseCase } from './settle-transaction.use-case';

export type PaymentEventOutcome = 'SETTLED' | 'ALREADY_SETTLED' | 'IGNORED';

@Injectable()
export class HandlePaymentEventUseCase {
  constructor(
    private readonly verifier: PaymentEventVerifier,
    private readonly transactions: TransactionRepository,
    private readonly settleTransaction: SettleTransactionUseCase,
  ) {}

  async execute(payload: unknown): Promise<Result<PaymentEventOutcome, InvalidEventSignature>> {
    return andThenAsync(this.verifier.verify(payload), async (event) =>
      ok(await this.apply(event)),
    );
  }

  // Every verified event is acknowledged, so the payment gateway stops retrying it.
  private async apply(event: PaymentEvent): Promise<PaymentEventOutcome> {
    if (event.type !== 'TRANSACTION_UPDATED' || !isFinalStatus(event.status)) {
      return 'IGNORED';
    }

    const transaction = await this.transactions.findByReference(event.reference);
    if (!transaction) {
      return 'IGNORED';
    }

    const settled = await this.settleTransaction.execute(
      transaction.id,
      event.status,
      event.gatewayTransactionId,
    );
    return settled.ok ? 'SETTLED' : 'ALREADY_SETTLED';
  }
}
