import { Quantity, validateQuantity } from '../domain/quantity';

export const aQuantity = (value: number): Quantity => {
  const result = validateQuantity('test-product', value);
  if (!result.ok) {
    throw new Error(`${value} is not a valid quantity`);
  }

  return result.value;
};
