import { InMemoryDeliveryRepository } from '../infrastructure/persistence/in-memory-delivery.repository';
import { aDelivery } from './delivery.builder';

describe('InMemoryDeliveryRepository', () => {
  it('should find a delivery by its transaction', async () => {
    const repository = new InMemoryDeliveryRepository();
    const delivery = aDelivery();

    await repository.create(delivery);

    expect(await repository.findByTransactionId(delivery.transactionId)).toEqual(delivery);
  });

  it('should ignore a second delivery for the same transaction', async () => {
    const repository = new InMemoryDeliveryRepository();
    const first = aDelivery({ id: 'a3f1c0de-0000-4000-8000-000000000001' });

    await repository.create(first);
    await repository.create(aDelivery({ id: 'a3f1c0de-0000-4000-8000-000000000002' }));

    expect(repository.all()).toEqual([first]);
  });

  it('should return null when the transaction has no delivery', async () => {
    const repository = new InMemoryDeliveryRepository();

    expect(await repository.findByTransactionId('missing')).toBeNull();
  });
});
