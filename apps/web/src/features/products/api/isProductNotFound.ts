import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { SerializedError } from '@reduxjs/toolkit';

// The API answers 400 to an id that isn't a UUID, which for the shopper is the same as a missing product.
const NOT_FOUND_STATUSES: ReadonlySet<unknown> = new Set([400, 404]);

export function isProductNotFound(
  error: FetchBaseQueryError | SerializedError | undefined,
): boolean {
  return error !== undefined && 'status' in error && NOT_FOUND_STATUSES.has(error.status);
}
