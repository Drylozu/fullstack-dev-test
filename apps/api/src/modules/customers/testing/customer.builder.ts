import { Customer } from '../domain/customer';

export const aCustomer = (overrides: Partial<Customer> = {}): Customer => ({
  id: '7b1d3c9e-2f4a-4c1b-9d8e-3a5f6b7c8d90',
  fullName: 'Ana Gómez',
  email: 'ana@example.com',
  phone: '3001234567',
  ...overrides,
});
