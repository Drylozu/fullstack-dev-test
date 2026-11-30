import { err, ok } from '../../../shared/result';
import { MAX_UNITS_PER_PURCHASE, validateQuantity } from '../domain/quantity';
import { invalidQuantity } from '../domain/stock.errors';

const productId = '0f8c3a52-5d0e-4b8a-9a3e-1f2bcccd4e10';

describe('validateQuantity', () => {
  it.each([1, MAX_UNITS_PER_PURCHASE])('should accept %p', (value) => {
    expect(validateQuantity(productId, value)).toEqual(ok(value));
  });

  it.each([0, -1, -5, 1.5, NaN, Infinity, -Infinity, MAX_UNITS_PER_PURCHASE + 1])(
    'should reject %p',
    (value) => {
      expect(validateQuantity(productId, value)).toEqual(err(invalidQuantity(productId, value)));
    },
  );
});
