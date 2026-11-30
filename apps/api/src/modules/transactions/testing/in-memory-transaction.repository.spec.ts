import { InMemoryTransactionRepository } from '../infrastructure/persistence/in-memory-transaction.repository';
import { aTransaction } from './transaction.builder';

describe('InMemoryTransactionRepository', () => {
  it('should find a saved transaction by id and by reference', async () => {
    const repository = new InMemoryTransactionRepository();
    const transaction = aTransaction();

    await repository.save(transaction);

    expect(await repository.findById(transaction.id)).toEqual(transaction);
    expect(await repository.findByReference(transaction.reference)).toEqual(transaction);
    expect(await repository.findByReference('ORBY-missing')).toBeNull();
  });

  it('should attach the gateway id', async () => {
    const transaction = aTransaction();
    const repository = new InMemoryTransactionRepository([transaction]);

    await repository.attachGatewayTransactionId(transaction.id, 'gw-1');

    expect(await repository.findById(transaction.id)).toMatchObject({
      gatewayTransactionId: 'gw-1',
    });
  });

  it('should settle a PENDING transaction only once', async () => {
    const transaction = aTransaction({ gatewayTransactionId: 'gw-1' });
    const repository = new InMemoryTransactionRepository([transaction]);

    const first = await repository.settle(transaction.id, 'DECLINED');
    const second = await repository.settle(transaction.id, 'APPROVED', 'gw-2');

    expect([first, second]).toEqual([true, false]);
    expect(await repository.findById(transaction.id)).toMatchObject({
      status: 'DECLINED',
      gatewayTransactionId: 'gw-1',
    });
  });

  it('should not settle or update a transaction it does not have', async () => {
    const repository = new InMemoryTransactionRepository();

    await repository.attachGatewayTransactionId('missing', 'gw-1');

    expect(await repository.settle('missing', 'APPROVED')).toBe(false);
    expect(repository.all()).toEqual([]);
  });
});
