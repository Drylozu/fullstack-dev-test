import { sql } from 'drizzle-orm';
import { char, check, index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { customersTable } from '../../../customers/infrastructure/persistence/customer.schema';
import { productsTable } from '../../../products/infrastructure/persistence/product.schema';
import { CARD_BRANDS, Installments, TRANSACTION_STATUSES } from '../../domain/transaction';

export const transactionsTable = pgTable(
  'transactions',
  {
    id: uuid('id').primaryKey(),
    reference: text('reference').notNull().unique(),
    productId: uuid('product_id')
      .notNull()
      .references(() => productsTable.id),
    productName: text('product_name').notNull(),
    quantity: integer('quantity').notNull(),
    productAmountInCents: integer('product_amount_in_cents').notNull(),
    baseFeeInCents: integer('base_fee_in_cents').notNull(),
    deliveryFeeInCents: integer('delivery_fee_in_cents').notNull(),
    totalInCents: integer('total_in_cents').notNull(),
    currency: char('currency', { length: 3, enum: ['COP'] }).notNull(),
    // The CHECK below keeps the column to the installment options.
    installments: integer('installments').$type<Installments>().notNull(),
    cardBrand: text('card_brand', { enum: CARD_BRANDS }).notNull(),
    cardLastFour: char('card_last_four', { length: 4 }).notNull(),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => customersTable.id),
    deliveryFullName: text('delivery_full_name').notNull(),
    deliveryPhone: text('delivery_phone').notNull(),
    deliveryAddress: text('delivery_address').notNull(),
    deliveryCity: text('delivery_city').notNull(),
    deliveryDepartment: text('delivery_department').notNull(),
    status: text('status', { enum: TRANSACTION_STATUSES }).notNull(),
    gatewayTransactionId: text('gateway_transaction_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('transactions_status_idx').on(table.status),
    check('transactions_quantity_positive', sql`${table.quantity} > 0`),
    check('transactions_product_amount_positive', sql`${table.productAmountInCents} > 0`),
    check('transactions_base_fee_not_negative', sql`${table.baseFeeInCents} >= 0`),
    check('transactions_delivery_fee_not_negative', sql`${table.deliveryFeeInCents} >= 0`),
    check(
      'transactions_total_is_sum',
      sql`${table.totalInCents} = ${table.productAmountInCents} + ${table.baseFeeInCents} + ${table.deliveryFeeInCents}`,
    ),
    check('transactions_total_positive', sql`${table.totalInCents} > 0`),
    check('transactions_currency_is_cop', sql`${table.currency} = 'COP'`),
    check(
      'transactions_installments_valid',
      sql`${table.installments} IN (1, 2, 3, 6, 12, 24, 36)`,
    ),
    check('transactions_card_brand_valid', sql`${table.cardBrand} IN ('visa', 'mastercard')`),
    check('transactions_card_last_four_digits', sql`${table.cardLastFour} ~ '^[0-9]{4}$'`),
    check(
      'transactions_status_valid',
      sql`${table.status} IN ('PENDING', 'APPROVED', 'DECLINED', 'VOIDED', 'ERROR')`,
    ),
  ],
);

export type TransactionRow = typeof transactionsTable.$inferSelect;
export type NewTransactionRow = typeof transactionsTable.$inferInsert;
