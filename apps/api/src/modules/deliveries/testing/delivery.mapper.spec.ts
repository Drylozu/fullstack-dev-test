import { toDelivery, toDeliveryRow } from '../infrastructure/persistence/delivery.mapper';
import { DeliveryRow } from '../infrastructure/persistence/delivery.schema';
import { aDelivery } from './delivery.builder';

const aDeliveryRow = (overrides: Partial<DeliveryRow> = {}): DeliveryRow => ({
  id: '5c2e8f1a-3b4d-4e6f-8a9b-0c1d2e3f4a5b',
  transactionId: '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a',
  productId: '0f8c3a52-5d0e-4b8a-9a3e-1f2bcccd4e10',
  customerId: '7b1d3c9e-2f4a-4c1b-9d8e-3a5f6b7c8d90',
  recipientFullName: 'Ana Gómez',
  recipientPhone: '3001234567',
  recipientAddress: 'Calle 10 # 20-30',
  recipientCity: 'Medellín',
  recipientDepartment: 'Antioquia',
  status: 'PENDING_DISPATCH',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  ...overrides,
});

describe('toDelivery', () => {
  it('should group the recipient columns into the recipient snapshot', () => {
    expect(toDelivery(aDeliveryRow())).toEqual(aDelivery());
  });

  it('should leave out database-only columns', () => {
    expect(toDelivery(aDeliveryRow())).not.toHaveProperty('createdAt');
  });
});

describe('toDeliveryRow', () => {
  it('should be the inverse of toDelivery', () => {
    const { createdAt: _createdAt, ...row } = aDeliveryRow();

    expect(toDeliveryRow(aDelivery())).toEqual(row);
  });
});
