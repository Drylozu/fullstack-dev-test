import { toCustomer } from '../infrastructure/persistence/customer.mapper';
import { CustomerRow } from '../infrastructure/persistence/customer.schema';
import { aCustomer } from './customer.builder';

const aCustomerRow = (overrides: Partial<CustomerRow> = {}): CustomerRow => ({
  id: '7b1d3c9e-2f4a-4c1b-9d8e-3a5f6b7c8d90',
  fullName: 'Ana Gómez',
  email: 'ana@example.com',
  phone: '3001234567',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-02T00:00:00Z'),
  ...overrides,
});

describe('toCustomer', () => {
  it('should map every customer field from the row', () => {
    const row = aCustomerRow();

    expect(toCustomer(row)).toEqual(
      aCustomer({ id: row.id, fullName: row.fullName, email: row.email, phone: row.phone }),
    );
  });

  it('should leave out database-only columns', () => {
    const customer = toCustomer(aCustomerRow());

    expect(customer).not.toHaveProperty('createdAt');
    expect(customer).not.toHaveProperty('updatedAt');
  });
});
