import { Module } from '@nestjs/common';
import { CustomerRepository } from './domain/customer.repository';
import { DrizzleCustomerRepository } from './infrastructure/persistence/drizzle-customer.repository';

// No controller: customers hold personal data and the API has no authentication yet.
@Module({
  providers: [{ provide: CustomerRepository, useClass: DrizzleCustomerRepository }],
  exports: [CustomerRepository],
})
export class CustomersModule {}
