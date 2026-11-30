import { sql } from 'drizzle-orm';
import { check, integer, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { productsTable } from '../../../products/infrastructure/persistence/product.schema';

export const stockTable = pgTable(
  'stock',
  {
    productId: uuid('product_id')
      .primaryKey()
      .references(() => productsTable.id),
    availableUnits: integer('available_units').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [check('stock_available_units_not_negative', sql`${table.availableUnits} >= 0`)],
);

export type StockRow = typeof stockTable.$inferSelect;
