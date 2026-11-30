import { Stock } from '../../domain/stock';
import { StockRow } from './stock.schema';

export const toStock = (row: StockRow): Stock => ({
  productId: row.productId,
  availableUnits: row.availableUnits,
});
