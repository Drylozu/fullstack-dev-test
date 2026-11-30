import { toStock } from '../infrastructure/persistence/stock.mapper';
import { StockRow } from '../infrastructure/persistence/stock.schema';
import { aStock } from './stock.builder';

const aStockRow = (overrides: Partial<StockRow> = {}): StockRow => ({
  productId: '0f8c3a52-5d0e-4b8a-9a3e-1f2bcccd4e10',
  availableUnits: 7,
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  ...overrides,
});

describe('toStock', () => {
  it('should map every stock field from the row', () => {
    const row = aStockRow();

    const stock = toStock(row);

    expect(stock).toEqual(aStock({ productId: row.productId, availableUnits: row.availableUnits }));
  });

  it('should leave out database-only columns', () => {
    const stock = toStock(aStockRow());

    expect(stock).not.toHaveProperty('updatedAt');
  });
});
