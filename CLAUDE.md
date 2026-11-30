# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Monorepo

npm workspaces with two apps under `apps/` and the AWS infrastructure in `infra/`:

- `apps/api`: NestJS 12 backend (CommonJS, TypeScript, `nodenext` resolution). Listens on `PORT`, 3000 by default. Routes live under `/api/v1`, and Swagger UI is at `/api/docs`. Postgres runs from the root `docker-compose.yml` and is reached through Drizzle ORM with `pg`. `@nestjs/config` validates `PORT`, `DATABASE_URL` and the four `PAYMENT_GATEWAY_*` variables (base URL, private key, integrity secret and events secret) on startup (`src/config/environment.ts`), so the app doesn't start without them. Its error messages name a missing variable but never print its value. The seed script only needs `DATABASE_URL` (`validateDatabaseEnvironment`). `apps/api/CLAUDE.md` loads `apps/api/AGENTS.md`, which covers Nest 12 specifics and first-party packages. Read it before adding backend dependencies.
- `apps/web`: React 19 + Vite 8 frontend (ESM) for the Orby store. The dev server runs on port 5173. It uses Redux Toolkit with RTK Query for data and React Router in declarative mode only (`BrowserRouter`, `Routes`, `Route`, `Link`).
- `infra`: AWS CDK app in TypeScript that deploys everything to `us-east-2` (see `infra/README.md` for the architecture, the cost and the first deploy). It has three stacks: `OrbyGithubOidc` (the OIDC provider and the `orby-github-deploy` role, limited to `main`), `OrbyPaymentGatewaySecret` (the payment gateway secret, filled by hand) and `Orby` (VPC without NAT, RDS PostgreSQL 17, Fargate behind an internal ALB, S3 and CloudFront with a VPC origin for `/api/*`). The `Orby` stack is only synthesized when the payment gateway URL is passed with `-c paymentGatewayBaseUrl=<https URL>`; its origin goes into the CSP `connect-src`, so it is never written in the repo.

The Vite dev server proxies `/api` to `http://localhost:3000`. The web app reads its API base URL from `VITE_API_BASE_URL` (default `/api/v1`) and the payment gateway settings from `VITE_PAYMENT_GATEWAY_BASE_URL` and `VITE_PAYMENT_GATEWAY_PUBLIC_KEY`, which have no default: the app throws on startup if either is missing. `apps/web/src/shared/config/env.ts` is the only file that touches `import.meta.env`.

Dependencies install only into the root `node_modules`. Workspaces have none of their own, which is why `apps/web/vite.config.ts` points `cacheDir` there. Add packages from the root with `npm install <pkg> -w api`, `-w web` or `-w infra`. New install scripts must be allowed in `allowScripts` in the root `package.json`.

## Commands

Run everything from the repo root.

| Task | Command |
| --- | --- |
| Postgres for local dev | `docker compose up -d db` |
| API dev server (watch) | `npm run start:dev -w api` |
| Web dev server | `npm run dev -w web` |
| All unit tests | `npm test` |
| Coverage, all apps | `npm run test:cov` |
| Generate a migration from the schemas | `npm run db:generate -w api -- --name <name>` |
| Apply migrations | `npm run db:migrate -w api` |
| Seed products and stock (idempotent) | `npm run db:seed -w api` |
| API e2e tests | `npm run test:e2e -w api` |
| One test file | `npm test -w api -- src/modules/products/testing/products.controller.spec.ts` |
| One test by name | `npm test -w web -- src/features/products/pages/ProductListPage.test.tsx -t "opens the product detail page"` |
| Lint | `npm run lint --workspaces` (or `-w api` / `-w web` / `-w infra`) |
| Format | `npm run format --workspaces` (or `-w api` / `-w web` / `-w infra`) |
| Build and typecheck | `npm run build -w api`, `npm run build -w web` (`tsc -b && vite build`), `npm run build -w infra` (`tsc --noEmit`) |
| Apply migrations the way the container does | `npm run db:migrate:deploy -w api` (Drizzle's programmatic migrator, `src/database/migrate.ts`) |
| Build the API image | `docker build -f apps/api/Dockerfile .` (from the root, because of the lockfile) |
| Synthesize the CDK app | `npm run synth -w infra -- -c paymentGatewayBaseUrl=https://payment-gateway.example.com` |
| Diff against AWS | `npm run cdk -w infra -- diff Orby -c paymentGatewayBaseUrl=<URL>` |
| Deploy, destroy (ask first) | `npm run cdk -w infra -- deploy <stack> ...`, `npm run cdk -w infra -- destroy ...` (see `infra/README.md`) |

Run API tests through the npm scripts, not `npx jest`. The scripts set `NODE_OPTIONS=--experimental-vm-modules`, which Jest needs because Nest's packages are ESM only.

## Testing

Jest is the only test runner. Don't add Vitest, even though the web app uses Vite.

Coverage must stay above 80% in both apps and in `infra`; test:cov fails below that.

- API: unit tests are `*.spec.ts` files run by ts-jest in a node environment. Shared code keeps its spec next to it (`src/shared/result.spec.ts`). Feature modules keep their specs and test builders (such as `aProduct()`) in `src/modules/<module>/testing/`, and test use cases against the in-memory repositories in `infrastructure/persistence/` instead of mocks. E2E tests live in `apps/api/test/*.e2e-spec.ts`, use their own config (`test/jest-e2e.json`) and run against the Docker database. Before running them, start Postgres (`docker compose up -d db`), apply the migrations (`npm run db:migrate -w api`) and run the seed (`npm run db:seed -w api`), because they assert on the seeded products. `test/jest-e2e.json` runs the e2e files one at a time, because they share the database and `stock.e2e-spec.ts` and `transactions.e2e-spec.ts` add a product of their own while they run. Its setup file (`test/setup-env.ts`) sets fake `PAYMENT_GATEWAY_*` values, and `transactions.e2e-spec.ts` replaces the `PaymentGateway` provider with `FakePaymentGateway` through `overrideProvider`, so no test calls the real payment gateway. `FakePaymentGateway` decides each charge from the card token (`FAKE_CARD_TOKENS`). `jest.config.ts` leaves the Drizzle schemas, every Drizzle repository (`drizzle-*.repository.ts`) and `src/database/` out of unit coverage, since only the e2e tests reach them. `HttpPaymentGateway` is unit tested with a spy on the global `fetch`. Path aliases are read from `tsconfig.json` by `jest.config.ts`, so they aren't duplicated.
- API e2e hardening: every e2e file builds the app with `configureApp(app)` (`src/app.setup.ts`), the same function `main.ts` uses, so the tests run the real prefix, helmet, trust proxy and body limit. `http.e2e-spec.ts` covers the health check and the 429 of the checkout limit; `transactions.e2e-spec.ts` creates more transactions than that limit, so it turns rate limiting off with `overrideProvider(ThrottlerGuard)`. `src/app.setup.spec.ts` covers `configureApp` without a database.
- Infra: `infra/test/*.test.ts` (ts-jest) assert on the synthesized templates with `aws-cdk-lib/assertions`. They need no AWS credentials or Docker.
- Web: tests sit next to the code as `*.test.tsx` (@swc/jest, `jest-fixed-jsdom`, Testing Library). The scripts also set `NODE_OPTIONS=--experimental-vm-modules`, so Jest loads ESM-only packages (msw, react-router) with native `require(esm)` instead of transforming `node_modules`. `src/test/setup.ts` loads jest-dom matchers, mocks `shared/config/env.ts` with an absolute API URL and starts the MSW server. Handlers and typed fixtures live in `src/test/`, and `renderApp(route)` mounts the app with a new store and a `MemoryRouter`. Tests find elements by their UI text, so a copy change breaks them on purpose. CSS imports map to `identity-obj-proxy`, and image imports map to `__mocks__/fileMock.cjs`.

## Backend architecture

Each feature module lives in `src/modules/<module>/` with this layout:

```
src/modules/products/
├── domain/                      # Product type, error types, ProductRepository port
├── application/                 # Use cases (GetProductUseCase, ListProductsUseCase)
├── infrastructure/
│   ├── http/                    # Controller and response DTOs with @nestjs/swagger decorators
│   └── persistence/             # Drizzle schema, row mapper, Drizzle and in-memory repositories
├── testing/                     # Specs and test builders such as aProduct()
└── products.module.ts           # Binds the port to its adapter and registers the use cases
```

Modules: `health`, `products`, `stock`, `customers`, `deliveries` and `transactions`. `health` answers `GET /health` with `{ status: 'ok' }` after a `select 1` (`DatabaseProbe` port), or 503 `DATABASE_UNREACHABLE`; the load balancer checks it. `transactions` owns the checkout: pricing (`domain/pricing.ts`), the `Transaction` aggregate and its status rule, the `PaymentGateway` and `PaymentEventVerifier` ports, and the payment gateway adapter in `infrastructure/payment-gateway/` (`HttpPaymentGateway` with native `fetch`, the integrity signature, the event checksum and `FakePaymentGateway`). The gateway's raw request and response types stay inside that folder.

- `domain/` and `application/` don't import Nest HTTP, Drizzle or anything from `infrastructure/`.
- A repository port is an abstract class in `domain/` (`ProductRepository`). Nest uses it as the injection token, so use cases depend on it directly and the module binds the adapter with `{ provide: ProductRepository, useClass: DrizzleProductRepository }`. Tests pass an in-memory adapter instead.
- Controllers only handle HTTP: they read and validate the request (`ParseUUIDPipe` for ids, a zod schema for bodies and queries), call a use case, and turn its result into a response DTO or an HTTP exception. Business logic never lives in controllers.
- Bodies and queries are validated with zod through Nest's Standard Schema support: `@Body({ schema })` or `@Query({ schema })`, with the schema in `infrastructure/http/*.request.ts`. `AppModule` registers the `StandardSchemaValidationPipe` globally (`src/shared/http/validation.pipe.ts`). Use `z.strictObject` so unknown fields are rejected, and trim strings. Swagger builds the request schema from the zod schema, so add examples with `.meta({ example })` instead of `@ApiProperty`. Business rules such as the quantity range stay in the domain, not in the schema.
- Every error response has the body `{ statusCode, code, message }`. Controllers throw Nest exceptions with `{ code, message }` (`code` is the error `type`), and the global `HttpErrorFilter` (`src/shared/http/`) adds `statusCode`, names the code of a bare exception after its status (`VALIDATION_ERROR` for a 400) and hides unexpected errors behind `INTERNAL_ERROR`. Document error responses with `ApiErrorResponse`.
- Response DTOs copy fields one by one from the domain type, so database columns such as `created_at` never reach the JSON.
- Use cases return a `Result` (railway-oriented programming). Expected failures come back as the error side of the `Result`, not as thrown exceptions. The shared `Result` type and its helpers (`ok`, `err`, `map`, `andThen`, `fromNullable`...) live in `src/shared/result.ts`. Reuse them instead of making one per module.
- Errors are plain objects with a `type` discriminant in SCREAMING_SNAKE_CASE and a factory that builds them, for example `ProductNotFound` with `type: 'PRODUCT_NOT_FOUND'` and `productNotFound(productId)`. Controllers map them to HTTP with a `switch` on `error.type` that ends in a `never` check, so a new error type doesn't compile until it has a case.
- Stock reservations are atomic in the database: `reserve` is a single `UPDATE ... WHERE available_units >= quantity` that reports whether a row changed. Reading the stock and then writing it is forbidden, because two concurrent checkouts would both pass the read.
- Settling a transaction is atomic in the database too: `TransactionRepository.settle` is a single `UPDATE ... WHERE id = $1 AND status = 'PENDING'` that reports whether a row changed. The final status can arrive by polling and by webhook at the same time, so only the caller that gets `true` runs the effects (creating the delivery, or releasing the stock). Never read the status and then write it, and never run the effects without winning `settle`. `deliveries.transaction_id` is unique as a second guard.
- Customers and deliveries have no public endpoints: they hold personal data and the API has no authentication (OWASP Broken Object Level Authorization), so they are only written inside the transactions flow and `TransactionResponse` shows the delivery without the email or phone.
- Quantities are validated with the `Quantity` branded type in `src/modules/stock/domain/quantity.ts`. Only `validateQuantity` casts to it, so a `Quantity` is always an integer from 1 to `MAX_UNITS_PER_PURCHASE`.
- Persistence adapters stay thin: they run queries and convert rows with a pure mapper (`product.mapper.ts`) that has its own unit test.
- Each table's Drizzle schema sits in the `infrastructure/persistence/` folder of the module that owns it (`*.schema.ts`). `drizzle.config.ts` picks them up with a glob, and migrations are generated into `apps/api/drizzle/` and committed.
- `src/database/` holds the global `DatabaseModule`, which provides the Drizzle client under the `DATABASE` token and closes the pool on shutdown, plus the seed script and its data, and `migrate.ts`, which applies `apps/api/drizzle/` with Drizzle's programmatic migrator. The container runs it before starting the API.
- `src/app.setup.ts` (`configureApp`) sets the `api/v1` prefix, `trust proxy` to 2 hops (CloudFront and the load balancer), helmet with its defaults and a 100 kb JSON body limit (413 `PAYLOAD_TOO_LARGE`). CORS stays off: the web app and the API share the CloudFront origin. Swagger is served in production too.
- Rate limiting uses `@nestjs/throttler` through a global `ThrottlerGuard` (`src/shared/http/rate-limit.ts`): 120 requests a minute per client address, and 10 a minute on `POST /transactions` (`@Throttle(CHECKOUT_RATE_LIMIT)`). Going over answers 429 `TOO_MANY_REQUESTS`. The counters live in memory, so they are per task.
- `apps/api/Dockerfile` is multi-stage (`node:24-alpine`), built from the repo root with the root `.dockerignore` as an allow list. The runtime stage has production dependencies only, runs as `node`, trusts the RDS certificate bundle (`NODE_EXTRA_CA_CERTS`) for `sslmode=verify-full`, and runs `dist/database/migrate.js` before `dist/main.js`.

## Frontend architecture

```
apps/web/src/
├── app/            # store.ts (makeStore and typed hooks), router.tsx, App.tsx
├── features/<feature>/
│   ├── api/        # RTK Query slice and its response types
│   ├── components/ # Components that only this feature uses
│   └── pages/      # One component per route
├── shared/
│   ├── config/     # env.ts
│   ├── lib/        # Pure helpers (formatPrice, buildImageSources)
│   └── ui/         # Generic components (Button, Container, ErrorMessage, Skeleton)
├── styles/         # tokens.css and global.css
└── test/           # MSW server, handlers, fixtures and renderApp
```

- Styles are CSS Modules. They use only the custom properties in `src/styles/tokens.css`: no literal colors, sizes or spacing. If a token is missing, ask for it instead of inventing a value in a component.
- Layouts are mobile first and must not overflow horizontally at 375 px. Transitions sit inside `@media (prefers-reduced-motion: no-preference)`.
- UI text is Spanish with tuteo, short and literal, without exclamation marks or emojis. Text lives in the component that uses it unless several places repeat it.
- `features/checkout/` holds the card payment flow. `api/paymentGatewayApi.ts` is a separate RTK Query API that calls the payment gateway from the browser with the public key only; the gateway's raw response types stay inside that file. `domain/` has the pure card, delivery and form validators, `state/checkoutSlice.ts` the checkout state, and `state/checkoutPersistence.ts` saves it to `localStorage` through a listener middleware.
- `api/checkoutApi.ts` is the RTK Query API for our backend's checkout: the quote, creating a transaction and reading one (tag `Transaction`). When a transaction reaches a final status it invalidates the product's `Stock` tag in `productsApi` (`invalidateStock`). The steps are `payment` (`PaymentModal`), `summary` (`PaymentSummary`, a bottom sheet over the product page) and the result page at `/checkout/result/:transactionId`, which polls every 2 s while the status is `PENDING` (`useTransactionPolling`) and needs no `localStorage`, because the id is in the URL. The buy bar only shows the checkout while the product has stock, and a sold out product sends the checkout back to `idle`.
- The checkout persists an allow list of fields (`toPersistedCheckout`) and validates what it reads back, because `localStorage` is untrusted input. The payment session (card and acceptance tokens) lives only in memory. The card number, CVC and expiry never enter Redux: they stay in the payment form's local state and are gone when the modal closes. `redactCardDetails` hides the tokenization arguments from Redux DevTools.
- `src/test/setup.ts` adds a minimal `showModal`/`close`/Escape shim for `<dialog>`, because jsdom doesn't implement them, and clears `localStorage` after each test.

## Code style

- Code explains itself through clear names for variables, functions and types.
- Comments are one line and only appear when they must: the why behind a decision, a workaround, or an external constraint. No comments that restate the code, and no boilerplate JSDoc.
- Both apps format with Prettier using the root `.prettierrc` (`singleQuote`, `trailingComma: all`, `printWidth: 100`). Linting uses oxlint in both apps. The API runs it type-aware, with `no-floating-promises` set to error.

## Payment gateway confidentiality

Never write the payment provider's name or links to its documentation anywhere: code, comments, tests, commits, READMEs or PR descriptions. Call it "payment gateway" in English and "pasarela de pagos" in Spanish. Its environment variables use the `PAYMENT_GATEWAY` prefix (`VITE_PAYMENT_GATEWAY_*` in the web app).

## Secrets

Never commit secrets. `.gitignore` excludes every `.env*` file except `.env.example`, which is the reference for environment variables. The API's is `apps/api/.env.example`.

In AWS, `DATABASE_URL` and the four `PAYMENT_GATEWAY_*` values reach the task as ECS secrets from Secrets Manager. The payment gateway secret is filled by hand (`infra/README.md`), and GitHub Actions uses OIDC, so the repo holds no AWS keys.

## Deploying

Never run `cdk deploy`, `cdk destroy` or any command that creates, changes or deletes AWS resources without showing it to the user and getting their approval first. `cdk synth` and `cdk diff` are fine. `.github/workflows/ci.yml` checks every pull request and push to `main`. `.github/workflows/deploy.yml` deploys `main` after CI passes, using the GitHub Actions variables `AWS_DEPLOY_ROLE_ARN`, `VITE_PAYMENT_GATEWAY_BASE_URL` and `VITE_PAYMENT_GATEWAY_PUBLIC_KEY`.
