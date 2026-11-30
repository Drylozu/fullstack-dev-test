import { skipToken } from '@reduxjs/toolkit/query';
import { useEffect, useState } from 'react';
import { checkoutApi, useGetTransactionQuery } from './checkoutApi';

export const TRANSACTION_POLLING_INTERVAL_MS = 2_000;
export const PENDING_TIMEOUT_MS = 60_000;

export function useTransactionPolling(transactionId: string | undefined) {
  const queryArg = transactionId ?? skipToken;
  const [hasWaitedTooLong, setHasWaitedTooLong] = useState(false);
  // Reads the cached status first, because the polling interval depends on it.
  const cachedStatus = checkoutApi.endpoints.getTransaction.useQueryState(queryArg).data?.status;
  const isPending = cachedStatus === 'PENDING';
  const transactionQuery = useGetTransactionQuery(queryArg, {
    pollingInterval: isPending && !hasWaitedTooLong ? TRANSACTION_POLLING_INTERVAL_MS : 0,
  });

  useEffect(() => {
    if (!isPending || hasWaitedTooLong) return;
    const timer = setTimeout(() => setHasWaitedTooLong(true), PENDING_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [isPending, hasWaitedTooLong]);

  const checkAgain = () => {
    setHasWaitedTooLong(false);
    void transactionQuery.refetch();
  };

  return { ...transactionQuery, hasTimedOut: isPending && hasWaitedTooLong, checkAgain };
}
