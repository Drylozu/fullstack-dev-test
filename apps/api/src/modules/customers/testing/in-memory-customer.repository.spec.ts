import { InMemoryCustomerRepository } from '../infrastructure/persistence/in-memory-customer.repository';
import { aCustomer } from './customer.builder';

describe('InMemoryCustomerRepository', () => {
  it('should store a customer whose email is new', async () => {
    const repository = new InMemoryCustomerRepository();
    const candidate = aCustomer();

    const stored = await repository.upsertByEmail(candidate);

    expect(stored).toEqual(candidate);
    expect(await repository.findByEmail(candidate.email)).toEqual(candidate);
  });

  it('should keep the id and update the name and phone of a known email', async () => {
    const existing = aCustomer({ id: 'a3f1c0de-0000-4000-8000-000000000001' });
    const repository = new InMemoryCustomerRepository([existing]);

    const stored = await repository.upsertByEmail(
      aCustomer({
        id: 'a3f1c0de-0000-4000-8000-000000000002',
        fullName: 'Ana María Gómez',
        phone: '3109876543',
      }),
    );

    expect(stored).toEqual(
      aCustomer({ id: existing.id, fullName: 'Ana María Gómez', phone: '3109876543' }),
    );
  });

  it('should return null for an unknown email', async () => {
    const repository = new InMemoryCustomerRepository();

    expect(await repository.findByEmail('nobody@example.com')).toBeNull();
  });
});
