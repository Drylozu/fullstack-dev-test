# Orby API

NestJS 12 backend for the Orby store. It serves the products, the stock, the checkout quote and the card transactions under `/api/v1`, on PostgreSQL through Drizzle ORM. Swagger UI is at `/api/docs`.

The architecture, the data model, the payment flow and the local setup are in the [root README](../../README.md).

## Commands

Run them from the repo root:

| Task                                   | Command                                       |
| -------------------------------------- | --------------------------------------------- |
| Dev server (watch)                     | `npm run start:dev -w api`                    |
| Unit tests                             | `npm test -w api`                             |
| Unit tests with coverage               | `npm run test:cov -w api`                     |
| E2E tests (Postgres, migrated, seeded) | `npm run test:e2e -w api`                     |
| Generate a migration from the schemas  | `npm run db:generate -w api -- --name <name>` |
| Apply migrations                       | `npm run db:migrate -w api`                   |
| Seed products and stock                | `npm run db:seed -w api`                      |
| Export the OpenAPI document            | `npm run openapi:export -w api`               |
| Lint                                   | `npm run lint -w api`                         |
| Build                                  | `npm run build -w api`                        |

`.env.example` lists every environment variable. The API doesn't start without `DATABASE_URL` and the four `PAYMENT_GATEWAY_*` values.
