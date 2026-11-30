import { Product } from '../domain/product';

export const aProduct = (overrides: Partial<Product> = {}): Product => ({
  id: '0f8c3a52-5d0e-4b8a-9a3e-1f2bcccd4e10',
  name: 'Test product',
  description: 'A product for tests',
  imageUrl: 'https://example.com/product.webp',
  priceInCents: 15_000_000,
  currency: 'COP',
  ...overrides,
});
