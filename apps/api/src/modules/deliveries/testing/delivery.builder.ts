import { Delivery } from '../domain/delivery';

export const aDelivery = (overrides: Partial<Delivery> = {}): Delivery => ({
  id: '5c2e8f1a-3b4d-4e6f-8a9b-0c1d2e3f4a5b',
  transactionId: '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a',
  productId: '0f8c3a52-5d0e-4b8a-9a3e-1f2bcccd4e10',
  customerId: '7b1d3c9e-2f4a-4c1b-9d8e-3a5f6b7c8d90',
  recipient: {
    fullName: 'Ana Gómez',
    phone: '3001234567',
    address: 'Calle 10 # 20-30',
    city: 'Medellín',
    department: 'Antioquia',
  },
  status: 'PENDING_DISPATCH',
  ...overrides,
});
