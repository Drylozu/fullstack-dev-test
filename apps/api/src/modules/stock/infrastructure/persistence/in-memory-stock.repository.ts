import { Quantity } from '../../domain/quantity';
import { Stock } from '../../domain/stock';
import { StockRepository } from '../../domain/stock.repository';

export class InMemoryStockRepository extends StockRepository {
  private readonly stockByProductId: Map<string, Stock>;

  constructor(stock: readonly Stock[] = []) {
    super();
    this.stockByProductId = new Map(stock.map((entry) => [entry.productId, entry]));
  }

  async findAll(): Promise<Stock[]> {
    return [...this.stockByProductId.values()];
  }

  async findByProductId(productId: string): Promise<Stock | null> {
    return this.stockByProductId.get(productId) ?? null;
  }

  async reserve(productId: string, quantity: Quantity): Promise<boolean> {
    const stock = this.stockByProductId.get(productId);
    if (!stock || stock.availableUnits < quantity) {
      return false;
    }

    this.stockByProductId.set(productId, {
      ...stock,
      availableUnits: stock.availableUnits - quantity,
    });
    return true;
  }

  async release(productId: string, quantity: Quantity): Promise<void> {
    const stock = this.stockByProductId.get(productId);
    if (!stock) {
      return;
    }

    this.stockByProductId.set(productId, {
      ...stock,
      availableUnits: stock.availableUnits + quantity,
    });
  }
}
