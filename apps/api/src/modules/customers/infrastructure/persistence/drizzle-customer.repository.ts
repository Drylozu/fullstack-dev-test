import { Inject, Injectable } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';
import { DATABASE } from '../../../../database/database';
import type { Database } from '../../../../database/database';
import { Customer } from '../../domain/customer';
import { CustomerRepository } from '../../domain/customer.repository';
import { toCustomer } from './customer.mapper';
import { customersTable } from './customer.schema';

@Injectable()
export class DrizzleCustomerRepository extends CustomerRepository {
  constructor(@Inject(DATABASE) private readonly database: Database) {
    super();
  }

  async upsertByEmail(candidate: Customer): Promise<Customer> {
    // One statement, so two checkouts with the same new email can't both insert it.
    const [row] = await this.database
      .insert(customersTable)
      .values(candidate)
      .onConflictDoUpdate({
        target: customersTable.email,
        set: {
          fullName: sql`excluded.full_name`,
          phone: sql`excluded.phone`,
          updatedAt: sql`now()`,
        },
      })
      .returning();
    return toCustomer(row);
  }

  async findByEmail(email: string): Promise<Customer | null> {
    const [row] = await this.database
      .select()
      .from(customersTable)
      .where(eq(customersTable.email, email))
      .limit(1);
    return row ? toCustomer(row) : null;
  }
}
