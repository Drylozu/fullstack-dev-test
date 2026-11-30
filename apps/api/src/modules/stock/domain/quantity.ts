import { err, ok, Result } from '../../../shared/result';
import { invalidQuantity, InvalidQuantity } from './stock.errors';

export const MAX_UNITS_PER_PURCHASE = 5;

export type Quantity = number & { readonly __brand: 'Quantity' };

export function validateQuantity(
  productId: string,
  value: number,
): Result<Quantity, InvalidQuantity> {
  const isValid = Number.isInteger(value) && value > 0 && value <= MAX_UNITS_PER_PURCHASE;
  if (!isValid) {
    return err(invalidQuantity(productId, value));
  }

  return ok(value as Quantity);
}
