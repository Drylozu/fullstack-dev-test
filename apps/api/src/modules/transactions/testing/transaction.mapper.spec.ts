import { toTransaction, toTransactionRow } from '../infrastructure/persistence/transaction.mapper';
import { TransactionRow } from '../infrastructure/persistence/transaction.schema';
import { aTransaction } from './transaction.builder';

const aTransactionRow = (overrides: Partial<TransactionRow> = {}): TransactionRow => ({
  ...(toTransactionRow(aTransaction()) as TransactionRow),
  ...overrides,
});

describe('toTransaction', () => {
  it('should group the delivery columns into the delivery address snapshot', () => {
    expect(toTransaction(aTransactionRow())).toEqual(aTransaction());
  });

  it('should map a settled row', () => {
    const row = aTransactionRow({ status: 'APPROVED', gatewayTransactionId: 'gw-1' });

    expect(toTransaction(row)).toEqual(
      aTransaction({ status: 'APPROVED', gatewayTransactionId: 'gw-1' }),
    );
  });

  it('should refuse a row with a quantity out of range', () => {
    expect(() => toTransaction(aTransactionRow({ quantity: 0 }))).toThrow(
      'has an invalid quantity',
    );
  });
});

describe('toTransactionRow', () => {
  it('should flatten the delivery address into columns', () => {
    expect(toTransactionRow(aTransaction())).toMatchObject({
      deliveryFullName: 'Ana Gómez',
      deliveryPhone: '3001234567',
      deliveryAddress: 'Calle 10 # 20-30',
      deliveryCity: 'Medellín',
      deliveryDepartment: 'Antioquia',
    });
  });
});
