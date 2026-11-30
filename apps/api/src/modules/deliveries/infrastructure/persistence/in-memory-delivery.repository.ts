import { Delivery } from '../../domain/delivery';
import { DeliveryRepository } from '../../domain/delivery.repository';

export class InMemoryDeliveryRepository extends DeliveryRepository {
  private readonly deliveriesByTransactionId = new Map<string, Delivery>();

  async create(delivery: Delivery): Promise<void> {
    if (!this.deliveriesByTransactionId.has(delivery.transactionId)) {
      this.deliveriesByTransactionId.set(delivery.transactionId, delivery);
    }
  }

  async findByTransactionId(transactionId: string): Promise<Delivery | null> {
    return this.deliveriesByTransactionId.get(transactionId) ?? null;
  }

  all(): Delivery[] {
    return [...this.deliveriesByTransactionId.values()];
  }
}
