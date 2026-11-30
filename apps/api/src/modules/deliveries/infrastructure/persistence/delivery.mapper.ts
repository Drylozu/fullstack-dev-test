import { Delivery } from '../../domain/delivery';
import { DeliveryRow, NewDeliveryRow } from './delivery.schema';

export const toDelivery = (row: DeliveryRow): Delivery => ({
  id: row.id,
  transactionId: row.transactionId,
  productId: row.productId,
  customerId: row.customerId,
  recipient: {
    fullName: row.recipientFullName,
    phone: row.recipientPhone,
    address: row.recipientAddress,
    city: row.recipientCity,
    department: row.recipientDepartment,
  },
  status: row.status,
});

export const toDeliveryRow = (delivery: Delivery): NewDeliveryRow => ({
  id: delivery.id,
  transactionId: delivery.transactionId,
  productId: delivery.productId,
  customerId: delivery.customerId,
  recipientFullName: delivery.recipient.fullName,
  recipientPhone: delivery.recipient.phone,
  recipientAddress: delivery.recipient.address,
  recipientCity: delivery.recipient.city,
  recipientDepartment: delivery.recipient.department,
  status: delivery.status,
});
