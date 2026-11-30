import { Customer } from '../../domain/customer';
import { CustomerRow } from './customer.schema';

export const toCustomer = (row: CustomerRow): Customer => ({
  id: row.id,
  fullName: row.fullName,
  email: row.email,
  phone: row.phone,
});
