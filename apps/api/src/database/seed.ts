import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { PgColumn } from 'drizzle-orm/pg-core';
import { Pool } from 'pg';
import { validateDatabaseEnvironment } from '../config/environment';
import { productsTable } from '../modules/products/infrastructure/persistence/product.schema';
import { stockTable } from '../modules/stock/infrastructure/persistence/stock.schema';
import { seedProducts } from './seed-data';

const excluded = (column: PgColumn) => sql.raw(`excluded.${column.name}`);

async function seed(): Promise<void> {
  const { DATABASE_URL } = validateDatabaseEnvironment(process.env);
  const pool = new Pool({ connectionString: DATABASE_URL });
  const database = drizzle({ client: pool });

  try {
    await database.transaction(async (transaction) => {
      await transaction
        .insert(productsTable)
        .values(seedProducts.map(({ availableUnits: _availableUnits, ...product }) => product))
        .onConflictDoUpdate({
          target: productsTable.id,
          set: {
            name: excluded(productsTable.name),
            description: excluded(productsTable.description),
            imageUrl: excluded(productsTable.imageUrl),
            priceInCents: excluded(productsTable.priceInCents),
            currency: excluded(productsTable.currency),
          },
        });

      await transaction
        .insert(stockTable)
        .values(seedProducts.map(({ id, availableUnits }) => ({ productId: id, availableUnits })))
        .onConflictDoUpdate({
          target: stockTable.productId,
          set: { availableUnits: excluded(stockTable.availableUnits), updatedAt: sql`now()` },
        });
    });
  } finally {
    await pool.end();
  }
}

seed().then(
  () => console.log(`Seeded ${seedProducts.length} products and their stock.`),
  (error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  },
);
