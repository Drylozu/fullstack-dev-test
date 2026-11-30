import { Quantity } from './quantity';
import { Stock } from './stock';

export abstract class StockRepository {
  abstract findAll(): Promise<Stock[]>;
  abstract findByProductId(productId: string): Promise<Stock | null>;
  // Atomic: takes the units only if enough are left. False when they aren't or there is no row.
  abstract reserve(productId: string, quantity: Quantity): Promise<boolean>;
  abstract release(productId: string, quantity: Quantity): Promise<void>;
}
