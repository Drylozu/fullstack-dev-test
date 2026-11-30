import { Result } from '../../../shared/result';
import { Currency } from './pricing';
import { Installments, TransactionStatus } from './transaction';
import { PaymentGatewayRejected, PaymentGatewayUnavailable } from './transaction.errors';

export type ChargeRequest = Readonly<{
  reference: string;
  amountInCents: number;
  currency: Currency;
  customerEmail: string;
  cardToken: string;
  installments: Installments;
  acceptanceToken: string;
  acceptPersonalAuth: string;
}>;

export type ChargeOutcome = Readonly<{
  gatewayTransactionId: string;
  status: TransactionStatus;
}>;

export abstract class PaymentGateway {
  abstract charge(request: ChargeRequest): Promise<Result<ChargeOutcome, PaymentGatewayRejected>>;
  abstract findStatus(
    gatewayTransactionId: string,
  ): Promise<Result<TransactionStatus, PaymentGatewayUnavailable>>;
}
