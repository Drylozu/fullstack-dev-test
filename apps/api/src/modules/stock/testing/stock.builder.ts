import { Stock } from '../domain/stock';

export const aStock = (overrides: Partial<Stock> = {}): Stock => ({
  productId: '0f8c3a52-5d0e-4b8a-9a3e-1f2bcccd4e10',
  availableUnits: 10,
  ...overrides,
});
