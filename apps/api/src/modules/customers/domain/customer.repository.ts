import { Customer } from './customer';

export abstract class CustomerRepository {
  // Keyed by email: a new email inserts the candidate, a known one updates its name and phone
  // and keeps its id. Returns the stored customer.
  abstract upsertByEmail(candidate: Customer): Promise<Customer>;
  abstract findByEmail(email: string): Promise<Customer | null>;
}
