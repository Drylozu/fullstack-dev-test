import { toProduct } from '../infrastructure/persistence/product.mapper';
import { ProductRow } from '../infrastructure/persistence/product.schema';
import { aProduct } from './product.builder';

const aProductRow = (overrides: Partial<ProductRow> = {}): ProductRow => ({
  id: '0f8c3a52-5d0e-4b8a-9a3e-1f2bcccd4e10',
  name: 'Test product',
  description: 'A product for tests',
  imageUrl: '/images/products/test-product.webp',
  priceInCents: 15_000_000,
  currency: 'COP',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  ...overrides,
});

describe('toProduct', () => {
  it('should map every product field from the row', () => {
    const row = aProductRow();

    const product = toProduct(row);

    expect(product).toEqual(
      aProduct({
        id: row.id,
        name: row.name,
        description: row.description,
        imageUrl: row.imageUrl,
        priceInCents: row.priceInCents,
        currency: row.currency,
      }),
    );
  });

  it('should leave out database-only columns', () => {
    const product = toProduct(aProductRow());

    expect(product).not.toHaveProperty('createdAt');
  });
});
