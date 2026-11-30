export type TransactionStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR';

export type FinalTransactionStatus = Exclude<TransactionStatus, 'PENDING'>;

export function isFinalStatus(status: TransactionStatus): status is FinalTransactionStatus {
  return status !== 'PENDING';
}
