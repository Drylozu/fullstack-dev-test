import { defineConfig } from 'drizzle-kit';

// drizzle-kit loads apps/api/.env into process.env before reading this file.
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL is not set. Copy .env.example to .env and fill it in.');
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/modules/*/infrastructure/persistence/*.schema.ts',
  out: './drizzle',
  dbCredentials: { url: databaseUrl },
  strict: true,
});
