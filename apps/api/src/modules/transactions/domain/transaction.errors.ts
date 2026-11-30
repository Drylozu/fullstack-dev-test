import { TransactionStatus } from './transaction';

export type TransactionNotFound = {
  readonly type: 'TRANSACTION_NOT_FOUND';
  readonly transactionId: string;
};
export type InvalidTransition = {
  readonly type: 'INVALID_TRANSITION';
  readonly transactionId: string;
  readonly from: TransactionStatus;
  readonly to: TransactionStatus;
};
export type InvalidEventSignature = { readonly type: 'INVALID_EVENT_SIGNATURE' };
export type PaymentGatewayRejected = {
  readonly type: 'PAYMENT_GATEWAY_REJECTED';
  readonly reason: string;
};
export type PaymentGatewayUnavailable = {
  readonly type: 'PAYMENT_GATEWAY_UNAVAILABLE';
  readonly reason: string;
};

export const transactionNotFound = (transactionId: string): TransactionNotFound => ({
  type: 'TRANSACTION_NOT_FOUND',
  transactionId,
});

export const invalidTransition = (
  transactionId: string,
  from: TransactionStatus,
  to: TransactionStatus,
): InvalidTransition => ({ type: 'INVALID_TRANSITION', transactionId, from, to });

export const invalidEventSignature = (): InvalidEventSignature => ({
  type: 'INVALID_EVENT_SIGNATURE',
});

export const paymentGatewayRejected = (reason: string): PaymentGatewayRejected => ({
  type: 'PAYMENT_GATEWAY_REJECTED',
  reason,
});

export const paymentGatewayUnavailable = (reason: string): PaymentGatewayUnavailable => ({
  type: 'PAYMENT_GATEWAY_UNAVAILABLE',
  reason,
});
