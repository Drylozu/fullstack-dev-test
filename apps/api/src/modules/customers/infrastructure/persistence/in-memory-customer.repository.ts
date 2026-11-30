import { Customer } from '../../domain/customer';
import { CustomerRepository } from '../../domain/customer.repository';

export class InMemoryCustomerRepository extends CustomerRepository {
  private readonly customersByEmail: Map<string, Customer>;

  constructor(customers: readonly Customer[] = []) {
    super();
    this.customersByEmail = new Map(customers.map((customer) => [customer.email, customer]));
  }

  async upsertByEmail(candidate: Customer): Promise<Customer> {
    const existing = this.customersByEmail.get(candidate.email);
    const stored = existing ? { ...candidate, id: existing.id } : candidate;
    this.customersByEmail.set(candidate.email, stored);
    return stored;
  }

  async findByEmail(email: string): Promise<Customer | null> {
    return this.customersByEmail.get(email) ?? null;
  }
}
