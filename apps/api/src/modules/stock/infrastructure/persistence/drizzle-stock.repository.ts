import { Inject, Injectable } from '@nestjs/common';
import { and, eq, gte, sql } from 'drizzle-orm';
import { DATABASE } from '../../../../database/database';
import type { Database } from '../../../../database/database';
import { Quantity } from '../../domain/quantity';
import { Stock } from '../../domain/stock';
import { StockRepository } from '../../domain/stock.repository';
import { toStock } from './stock.mapper';
import { stockTable } from './stock.schema';

@Injectable()
export class DrizzleStockRepository extends StockRepository {
  constructor(@Inject(DATABASE) private readonly database: Database) {
    super();
  }

  async findAll(): Promise<Stock[]> {
    const rows = await this.database.select().from(stockTable);
    return rows.map(toStock);
  }

  async findByProductId(productId: string): Promise<Stock | null> {
    const [row] = await this.database
      .select()
      .from(stockTable)
      .where(eq(stockTable.productId, productId))
      .limit(1);
    return row ? toStock(row) : null;
  }

  async reserve(productId: string, quantity: Quantity): Promise<boolean> {
    // The availability check lives in the WHERE, so concurrent reservations can't oversell.
    const reservedRows = await this.database
      .update(stockTable)
      .set({
        availableUnits: sql`${stockTable.availableUnits} - ${quantity}`,
        updatedAt: sql`now()`,
      })
      .where(and(eq(stockTable.productId, productId), gte(stockTable.availableUnits, quantity)))
      .returning({ productId: stockTable.productId });
    return reservedRows.length > 0;
  }

  async release(productId: string, quantity: Quantity): Promise<void> {
    await this.database
      .update(stockTable)
      .set({
        availableUnits: sql`${stockTable.availableUnits} + ${quantity}`,
        updatedAt: sql`now()`,
      })
      .where(eq(stockTable.productId, productId));
  }
}
