import { join } from 'node:path';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import { validateDatabaseEnvironment } from '../config/environment';

// apps/api/drizzle, both from src/database with tsx and from dist/database in the container.
const MIGRATIONS_FOLDER = join(__dirname, '..', '..', 'drizzle');

async function runMigrations(): Promise<void> {
  const { DATABASE_URL } = validateDatabaseEnvironment(process.env);
  const pool = new Pool({ connectionString: DATABASE_URL });

  try {
    await migrate(drizzle({ client: pool }), { migrationsFolder: MIGRATIONS_FOLDER });
  } finally {
    await pool.end();
  }
}

runMigrations().then(
  () => console.log('Migrations applied.'),
  (error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  },
);
