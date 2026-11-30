import { sql } from 'drizzle-orm';
import { check, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { customersTable } from '../../../customers/infrastructure/persistence/customer.schema';
import { productsTable } from '../../../products/infrastructure/persistence/product.schema';
import { transactionsTable } from '../../../transactions/infrastructure/persistence/transaction.schema';

export const deliveriesTable = pgTable(
  'deliveries',
  {
    id: uuid('id').primaryKey(),
    transactionId: uuid('transaction_id')
      .notNull()
      .unique()
      .references(() => transactionsTable.id),
    productId: uuid('product_id')
      .notNull()
      .references(() => productsTable.id),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => customersTable.id),
    recipientFullName: text('recipient_full_name').notNull(),
    recipientPhone: text('recipient_phone').notNull(),
    recipientAddress: text('recipient_address').notNull(),
    recipientCity: text('recipient_city').notNull(),
    recipientDepartment: text('recipient_department').notNull(),
    status: text('status', { enum: ['PENDING_DISPATCH'] }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [check('deliveries_status_valid', sql`${table.status} IN ('PENDING_DISPATCH')`)],
);

export type DeliveryRow = typeof deliveriesTable.$inferSelect;
export type NewDeliveryRow = typeof deliveriesTable.$inferInsert;
