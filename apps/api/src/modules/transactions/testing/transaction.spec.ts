import { err, ok } from '../../../shared/result';
import {
  isFinalStatus,
  pendingTransaction,
  referenceFor,
  TransactionStatus,
  transition,
} from '../domain/transaction';
import { invalidTransition } from '../domain/transaction.errors';
import { aTransaction } from './transaction.builder';

const FINAL_STATUSES = ['APPROVED', 'DECLINED', 'VOIDED', 'ERROR'] as const;

describe('transition', () => {
  it.each(FINAL_STATUSES)('should let a PENDING transaction become %s', (status) => {
    const transaction = aTransaction({ status: 'PENDING' });

    expect(transition(transaction, status)).toEqual(ok(status));
  });

  it('should not let a PENDING transaction stay PENDING', () => {
    const transaction = aTransaction({ status: 'PENDING' });

    expect(transition(transaction, 'PENDING')).toEqual(
      err(invalidTransition(transaction.id, 'PENDING', 'PENDING')),
    );
  });

  const finalToAnyStatus = FINAL_STATUSES.flatMap((from) =>
    [...FINAL_STATUSES, 'PENDING' as const].map((to): [TransactionStatus, TransactionStatus] => [
      from,
      to,
    ]),
  );

  it.each(finalToAnyStatus)('should never change a %s transaction to %s', (from, to) => {
    const transaction = aTransaction({ status: from });

    expect(transition(transaction, to)).toEqual(err(invalidTransition(transaction.id, from, to)));
  });
});

describe('isFinalStatus', () => {
  it('should treat only PENDING as not final', () => {
    expect(isFinalStatus('PENDING')).toBe(false);
    expect(FINAL_STATUSES.every(isFinalStatus)).toBe(true);
  });
});

describe('pendingTransaction', () => {
  it('should start PENDING, without a gateway id, with a reference built from the id', () => {
    const {
      id,
      reference: _reference,
      status: _status,
      gatewayTransactionId: _gatewayTransactionId,
      createdAt: _createdAt,
      updatedAt: _updatedAt,
      ...details
    } = aTransaction({ status: 'APPROVED', gatewayTransactionId: 'gateway-id' });
    const now = new Date('2026-11-30T16:00:00Z');

    const transaction = pendingTransaction(id, details, now);

    expect(transaction).toEqual(aTransaction({ createdAt: now, updatedAt: now }));
    expect(transaction.reference).toBe(`ORBY-${id}`);
  });
});

describe('referenceFor', () => {
  it('should prefix the id with the store name', () => {
    expect(referenceFor('abc')).toBe('ORBY-abc');
  });
});
