import { sql } from 'drizzle-orm';
import { char, check, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const productsTable = pgTable(
  'products',
  {
    id: uuid('id').primaryKey(),
    name: text('name').notNull(),
    description: text('description').notNull(),
    imageUrl: text('image_url').notNull(),
    priceInCents: integer('price_in_cents').notNull(),
    currency: char('currency', { length: 3, enum: ['COP'] }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('products_price_in_cents_positive', sql`${table.priceInCents} > 0`),
    check('products_currency_is_cop', sql`${table.currency} = 'COP'`),
  ],
);

export type ProductRow = typeof productsTable.$inferSelect;
