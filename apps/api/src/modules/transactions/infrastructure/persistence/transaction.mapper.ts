import { validateQuantity } from '../../../stock/domain/quantity';
import { Transaction } from '../../domain/transaction';
import { NewTransactionRow, TransactionRow } from './transaction.schema';

export const toTransaction = (row: TransactionRow): Transaction => ({
  id: row.id,
  reference: row.reference,
  productId: row.productId,
  productName: row.productName,
  quantity: toQuantity(row),
  productAmountInCents: row.productAmountInCents,
  baseFeeInCents: row.baseFeeInCents,
  deliveryFeeInCents: row.deliveryFeeInCents,
  totalInCents: row.totalInCents,
  currency: row.currency,
  installments: row.installments,
  cardBrand: row.cardBrand,
  cardLastFour: row.cardLastFour,
  customerId: row.customerId,
  deliveryAddress: {
    fullName: row.deliveryFullName,
    phone: row.deliveryPhone,
    address: row.deliveryAddress,
    city: row.deliveryCity,
    department: row.deliveryDepartment,
  },
  status: row.status,
  gatewayTransactionId: row.gatewayTransactionId,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

export const toTransactionRow = (transaction: Transaction): NewTransactionRow => ({
  id: transaction.id,
  reference: transaction.reference,
  productId: transaction.productId,
  productName: transaction.productName,
  quantity: transaction.quantity,
  productAmountInCents: transaction.productAmountInCents,
  baseFeeInCents: transaction.baseFeeInCents,
  deliveryFeeInCents: transaction.deliveryFeeInCents,
  totalInCents: transaction.totalInCents,
  currency: transaction.currency,
  installments: transaction.installments,
  cardBrand: transaction.cardBrand,
  cardLastFour: transaction.cardLastFour,
  customerId: transaction.customerId,
  deliveryFullName: transaction.deliveryAddress.fullName,
  deliveryPhone: transaction.deliveryAddress.phone,
  deliveryAddress: transaction.deliveryAddress.address,
  deliveryCity: transaction.deliveryAddress.city,
  deliveryDepartment: transaction.deliveryAddress.department,
  status: transaction.status,
  gatewayTransactionId: transaction.gatewayTransactionId,
  createdAt: transaction.createdAt,
  updatedAt: transaction.updatedAt,
});

// A stored quantity always passed validateQuantity, so a bad one means a corrupted row.
function toQuantity(row: TransactionRow): Transaction['quantity'] {
  const quantity = validateQuantity(row.productId, row.quantity);
  if (!quantity.ok) {
    throw new Error(`Transaction ${row.id} has an invalid quantity`);
  }

  return quantity.value;
}
