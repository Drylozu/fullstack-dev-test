import { Module } from '@nestjs/common';
import { DeliveryRepository } from './domain/delivery.repository';
import { DrizzleDeliveryRepository } from './infrastructure/persistence/drizzle-delivery.repository';

// No controller: a delivery holds the recipient's personal data and the API has no
// authentication yet. Clients see it through the transaction it belongs to.
@Module({
  providers: [{ provide: DeliveryRepository, useClass: DrizzleDeliveryRepository }],
  exports: [DeliveryRepository],
})
export class DeliveriesModule {}
