import { Inject, Injectable } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { DATABASE } from '../../../../database/database';
import type { Database } from '../../../../database/database';
import { ProductRepository } from '../../domain/product.repository';
import { Product } from '../../domain/product';
import { toProduct } from './product.mapper';
import { productsTable } from './product.schema';

@Injectable()
export class DrizzleProductRepository extends ProductRepository {
  constructor(@Inject(DATABASE) private readonly database: Database) {
    super();
  }

  async findAll(): Promise<Product[]> {
    const rows = await this.database.select().from(productsTable).orderBy(asc(productsTable.name));
    return rows.map(toProduct);
  }

  async findById(id: string): Promise<Product | null> {
    const [row] = await this.database
      .select()
      .from(productsTable)
      .where(eq(productsTable.id, id))
      .limit(1);
    return row ? toProduct(row) : null;
  }
}
