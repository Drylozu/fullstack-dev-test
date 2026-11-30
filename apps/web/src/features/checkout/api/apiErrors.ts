import type { SerializedError } from '@reduxjs/toolkit';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { ApiErrorCode } from './types';

type RequestError = FetchBaseQueryError | SerializedError | undefined;

function apiErrorCode(error: RequestError): string | undefined {
  if (!error || !('status' in error)) return undefined;
  const { data } = error;
  if (typeof data !== 'object' || data === null || !('code' in data)) return undefined;
  return typeof data.code === 'string' ? data.code : undefined;
}

export function hasApiErrorCode(error: RequestError, code: ApiErrorCode): boolean {
  return apiErrorCode(error) === code;
}

// The API answers VALIDATION_ERROR to an id that isn't a UUID, which for the shopper is a missing transaction.
export function isTransactionNotFound(error: RequestError): boolean {
  return (
    hasApiErrorCode(error, 'TRANSACTION_NOT_FOUND') || hasApiErrorCode(error, 'VALIDATION_ERROR')
  );
}
