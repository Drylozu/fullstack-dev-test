import { err, ok, Result } from '../../../shared/result';
import { Quantity } from '../../stock/domain/quantity';
import { Currency } from './pricing';
import { invalidTransition, InvalidTransition } from './transaction.errors';

export const TRANSACTION_STATUSES = ['PENDING', 'APPROVED', 'DECLINED', 'VOIDED', 'ERROR'] as const;
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];
export type FinalTransactionStatus = Exclude<TransactionStatus, 'PENDING'>;

export const INSTALLMENT_OPTIONS = [1, 2, 3, 6, 12, 24, 36] as const;
export type Installments = (typeof INSTALLMENT_OPTIONS)[number];

export const CARD_BRANDS = ['visa', 'mastercard'] as const;
export type CardBrand = (typeof CARD_BRANDS)[number];

export type DeliveryAddress = Readonly<{
  fullName: string;
  phone: string;
  address: string;
  city: string;
  department: string;
}>;

export type Transaction = Readonly<{
  id: string;
  reference: string;
  productId: string;
  productName: string;
  quantity: Quantity;
  productAmountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
  currency: Currency;
  installments: Installments;
  cardBrand: CardBrand;
  cardLastFour: string;
  customerId: string;
  deliveryAddress: DeliveryAddress;
  status: TransactionStatus;
  gatewayTransactionId: string | null;
  createdAt: Date;
  updatedAt: Date;
}>;

export type TransactionDetails = Omit<
  Transaction,
  'id' | 'reference' | 'status' | 'gatewayTransactionId' | 'createdAt' | 'updatedAt'
>;

export const referenceFor = (transactionId: string): string => `ORBY-${transactionId}`;

export const pendingTransaction = (
  id: string,
  details: TransactionDetails,
  createdAt: Date,
): Transaction => ({
  ...details,
  id,
  reference: referenceFor(id),
  status: 'PENDING',
  gatewayTransactionId: null,
  createdAt,
  updatedAt: createdAt,
});

export const isFinalStatus = (status: TransactionStatus): status is FinalTransactionStatus =>
  status !== 'PENDING';

// Only a PENDING transaction moves, and only to a final status. A final status never changes.
export function transition(
  transaction: Pick<Transaction, 'id' | 'status'>,
  nextStatus: TransactionStatus,
): Result<FinalTransactionStatus, InvalidTransition> {
  if (transaction.status !== 'PENDING' || !isFinalStatus(nextStatus)) {
    return err(invalidTransition(transaction.id, transaction.status, nextStatus));
  }

  return ok(nextStatus);
}
