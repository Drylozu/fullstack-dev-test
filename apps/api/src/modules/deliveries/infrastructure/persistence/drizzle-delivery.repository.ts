import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DATABASE } from '../../../../database/database';
import type { Database } from '../../../../database/database';
import { Delivery } from '../../domain/delivery';
import { DeliveryRepository } from '../../domain/delivery.repository';
import { toDelivery, toDeliveryRow } from './delivery.mapper';
import { deliveriesTable } from './delivery.schema';

@Injectable()
export class DrizzleDeliveryRepository extends DeliveryRepository {
  constructor(@Inject(DATABASE) private readonly database: Database) {
    super();
  }

  async create(delivery: Delivery): Promise<void> {
    // The atomic settle already lets one caller through; the unique transaction_id is a second guard.
    await this.database
      .insert(deliveriesTable)
      .values(toDeliveryRow(delivery))
      .onConflictDoNothing({ target: deliveriesTable.transactionId });
  }

  async findByTransactionId(transactionId: string): Promise<Delivery | null> {
    const [row] = await this.database
      .select()
      .from(deliveriesTable)
      .where(eq(deliveriesTable.transactionId, transactionId))
      .limit(1);
    return row ? toDelivery(row) : null;
  }
}
