import { Delivery } from './delivery';

export abstract class DeliveryRepository {
  // A transaction has at most one delivery: a second one for the same transaction is ignored.
  abstract create(delivery: Delivery): Promise<void>;
  abstract findByTransactionId(transactionId: string): Promise<Delivery | null>;
}
