**English** | [Español](README.es.md)

# Orby store

[![CI](https://github.com/Drylozu/fullstack-dev-test/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Drylozu/fullstack-dev-test/actions/workflows/ci.yml)

Orby is a small online store with a card checkout. The customer picks a product, pays with a card through the payment gateway and sees the result on screen. The repo is an npm workspaces monorepo with a React 19 SPA (`apps/web`), a NestJS 12 API (`apps/api`) on PostgreSQL and the AWS infrastructure as CDK code (`infra`). It is deployed on AWS, and every push to `main` goes through CI and then deploys itself.

## Live demo

The app runs on CloudFront, and the API is served from the same domain:

- App: https://d9tgt1jtfppaj.cloudfront.net
- Swagger UI: https://d9tgt1jtfppaj.cloudfront.net/api/docs

The payment gateway runs in sandbox mode, so no real money moves. These cards are available for testing:

| Card number            | Result   |
| ---------------------- | -------- |
| `4242 4242 4242 4242`  | Approved |
| `4111 1111 1111 1111`  | Declined |
| Any other valid number | Error    |

Any future expiry date and any 3-digit CVC work.

## Screenshots

These are the five steps on an iPhone SE viewport (375 × 667), taken from the deployed site:

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/1-products.webp" width="150" alt="Product grid"><br>1. Products</td>
    <td align="center"><img src="docs/screenshots/2-product.webp" width="150" alt="Product detail with stock"><br>2. Product</td>
    <td align="center"><img src="docs/screenshots/3-payment.webp" width="150" alt="Card and delivery form"><br>3. Payment</td>
    <td align="center"><img src="docs/screenshots/4-summary.webp" width="150" alt="Summary with the price breakdown"><br>4. Summary</td>
    <td align="center"><img src="docs/screenshots/5-approved.webp" width="150" alt="Approved payment"><br>5. Result</td>
  </tr>
</table>

The same grid on a 1280 × 800 desktop:

<img src="docs/screenshots/0-desktop.webp" alt="Product grid on desktop">

## The 5-step flow

The checkout follows five steps, and each one maps to a route or a dialog:

1. **Products** (`/`): the grid shows every product with its price and units left. The stock comes from one `GET /stock` call instead of one per card.
2. **Product** (`/products/:productId`): the detail page shows the stock and a buy bar. The button only works while the product has units.
3. **Payment**: a modal asks for the card, the installments, the delivery details and the two acceptances. The browser tokenizes the card with the payment gateway, so the card number never reaches our API.
4. **Summary**: a bottom sheet over the product page shows the card, the address and the quote from the API: the product, a base fee of COP 3,000, a delivery fee of COP 10,000 and the total. Paying creates the transaction.
5. **Result** (`/checkout/result/:transactionId`): the page polls the transaction every 2 s while it is `PENDING`. Once it is final, it shows the outcome and goes back to the product after 10 s. If it is still `PENDING` after 60 s, polling stops and a button checks again.

The progress survives a refresh. A Redux listener middleware saves an allow list of checkout fields to `localStorage` (`orby:checkout:v1`): the step, the product, the delivery details, the installments and the card brand with its last 4 digits. On load the data is validated again, because `localStorage` is untrusted input. After a refresh in step 3 the modal opens again with the delivery details filled in. After a refresh in step 4 the checkout goes back to step 3 and the card has to be typed again, because the card token lives only in memory. The result page needs no storage, since the transaction id is in the URL.

## Tech stack and decisions

Each choice below has its reason next to it:

| Layer          | Choice                                        | Why                                                                                                                              |
| -------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Frontend       | React 19 + Vite 8, SPA with no framework      | The store has 3 routes and no SEO needs, so a static build on S3 and CloudFront is enough and needs no server.                   |
| State and data | Redux Toolkit + RTK Query                     | One store for the checkout state and the API cache. RTK Query handles polling, caching and tag invalidation of the stock.        |
| Routing        | React Router in declarative mode              | `BrowserRouter`, `Routes` and `Route` cover 3 routes. Data loaders would duplicate what RTK Query already does.                  |
| Styles         | CSS Modules + design tokens, no CSS framework | Scoped class names and one `tokens.css` with every color, size and spacing. No extra dependency and no runtime cost.             |
| Backend        | NestJS 12, CommonJS                           | Dependency injection fits ports and adapters. CommonJS lets Jest run the code without an ESM transform.                          |
| Persistence    | Drizzle ORM + PostgreSQL                      | Typed SQL with no hidden queries, so the atomic `UPDATE ... WHERE` statements are written as they run. Migrations are committed. |
| Validation     | zod through Nest's Standard Schema support    | One schema validates the body and also builds the Swagger request schema.                                                        |
| Tests          | Jest in the whole repo                        | One runner and one config style for the API, the web app and the infrastructure.                                                 |
| Infrastructure | AWS CDK in TypeScript                         | The infrastructure is code in the same language, and its templates are unit tested.                                              |
| CI/CD          | GitHub Actions with OIDC                      | Lint, tests and builds on every pull request. The deploy uses short-lived AWS credentials, so the repo holds no AWS keys.        |

## Architecture

The backend follows a hexagonal architecture, and the business flow is written with railway-oriented programming.

### Hexagonal architecture

Each feature module has a domain, an application layer and its adapters. The dependency rule is simple: `domain/` and `application/` never import Nest HTTP, Drizzle or anything from `infrastructure/`.

- **Ports** are abstract classes in `domain/`, such as `ProductRepository`, `StockRepository` and `PaymentGateway`. Nest uses the abstract class as the injection token, so a use case depends on the port directly.
- **Adapters** live in `infrastructure/`. The module binds each port to its adapter with `{ provide: ProductRepository, useClass: DrizzleProductRepository }`. Unit tests bind the in-memory adapters instead of mocks.
- **Controllers** only handle HTTP. They validate the request, call a use case and turn its result into a response DTO or an HTTP exception.

The modules are `health`, `products`, `stock`, `customers`, `deliveries` and `transactions`. `transactions` owns the checkout: pricing, the `Transaction` aggregate, the payment gateway port and its HTTP adapter.

### Railway-oriented programming

Use cases return a `Result` instead of throwing for expected failures. The shared type lives in `apps/api/src/shared/result.ts`, with `ok`, `err`, `map`, `mapError`, `andThen`, `andThenAsync` and `fromNullable`. Errors are plain objects with a `type` discriminant in SCREAMING_SNAKE_CASE, built by a factory such as `productNotFound(productId)`.

This is `CreateTransactionUseCase.execute`. Each step runs only if the previous one succeeded:

```ts
export type CreateTransactionError =
  InvalidQuantity | ProductNotFound | OutOfStock | TransactionNotFound;

async execute(input: CreateTransactionInput): Promise<Result<Transaction, CreateTransactionError>> {
  const quantity = validateQuantity(input.productId, input.quantity);
  const order = await andThenAsync(quantity, (validQuantity) =>
    this.findOrder(input.productId, validQuantity),
  );
  const reserved = await andThenAsync(order, (found) => this.reserve(found, input.customer));

  return andThenAsync(reserved, (reservedOrder) => this.charge(reservedOrder, input));
}
```

Controllers map each error to HTTP with a `switch` on `error.type` that ends in a `never` check. A new error type doesn't compile until it has a case.

### Folder structure

A backend module, `apps/api/src/modules/transactions/`:

```
transactions/
├── domain/                  # Transaction, pricing, errors, TransactionRepository and PaymentGateway ports
├── application/             # Quote, create, get and settle use cases, payment event handler
├── infrastructure/
│   ├── http/                # Controllers, zod request schemas, response DTOs
│   ├── payment-gateway/     # HttpPaymentGateway, integrity signature, event checksum, FakePaymentGateway
│   └── persistence/         # Drizzle schema, mapper, Drizzle and in-memory repositories
├── testing/                 # Specs and builders such as aTransaction()
└── transactions.module.ts   # Binds each port to its adapter
```

A frontend feature, `apps/web/src/features/checkout/`:

```
checkout/
├── api/          # checkoutApi (our API) and paymentGatewayApi (tokenization), transaction polling
├── components/   # PaymentModal, PaymentSummary, PaymentResult, MaskedCard
├── domain/       # Pure card, delivery and form validators
├── pages/        # PaymentResultPage
└── state/        # checkoutSlice and the localStorage persistence
```

## Data model

The schema has five tables. Each Drizzle schema lives in the module that owns it (`*.schema.ts`), and the migrations are in `apps/api/drizzle/`:

```mermaid
erDiagram
    products ||--|| stock : "has"
    products ||--o{ transactions : "is bought in"
    customers ||--o{ transactions : "pays"
    transactions ||--o| deliveries : "creates when approved"
    products ||--o{ deliveries : "is shipped in"
    customers ||--o{ deliveries : "receives"

    products {
        uuid id PK
        text name
        text description
        text image_url
        integer price_in_cents "CHECK > 0"
        char(3) currency "CHECK = COP"
        timestamptz created_at
    }
    stock {
        uuid product_id PK, FK
        integer available_units "CHECK >= 0"
        timestamptz updated_at
    }
    customers {
        uuid id PK
        text full_name
        text email UK
        text phone
        timestamptz created_at
        timestamptz updated_at
    }
    transactions {
        uuid id PK
        text reference UK "ORBY-id"
        uuid product_id FK
        text product_name
        integer quantity "CHECK > 0"
        integer product_amount_in_cents "CHECK > 0"
        integer base_fee_in_cents "CHECK >= 0"
        integer delivery_fee_in_cents "CHECK >= 0"
        integer total_in_cents "CHECK = sum of the three, > 0"
        char(3) currency "CHECK = COP"
        integer installments "CHECK IN 1,2,3,6,12,24,36"
        text card_brand "CHECK IN visa, mastercard"
        char(4) card_last_four "CHECK 4 digits"
        uuid customer_id FK
        text delivery_full_name
        text delivery_phone
        text delivery_address
        text delivery_city
        text delivery_department
        text status "CHECK IN PENDING, APPROVED, DECLINED, VOIDED, ERROR"
        text gateway_transaction_id "nullable"
        timestamptz created_at
        timestamptz updated_at
    }
    deliveries {
        uuid id PK
        uuid transaction_id FK, UK
        uuid product_id FK
        uuid customer_id FK
        text recipient_full_name
        text recipient_phone
        text recipient_address
        text recipient_city
        text recipient_department
        text status "CHECK IN PENDING_DISPATCH"
        timestamptz created_at
    }
```

A few details matter here:

- Money is stored as integer cents, so no amount goes through floating point.
- `transactions` copies the product name, the amounts and the delivery address, because the record must keep what the customer paid for even if the product changes later.
- `transactions.status` has an index, and `deliveries.transaction_id` is unique as a second guard against two deliveries for one payment.
- `customers.email` is unique, and the checkout upserts the customer by email.

## API

The API lives under `/api/v1`. These are the endpoints:

| Method | Path                                 | Description                                                               | Status codes                                                                                                            |
| ------ | ------------------------------------ | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| GET    | `/health`                            | Liveness check with a `select 1`, used by the load balancer               | 200, 503 `DATABASE_UNREACHABLE`                                                                                         |
| GET    | `/products`                          | Lists the products                                                        | 200                                                                                                                     |
| GET    | `/products/{id}`                     | Returns one product                                                       | 200, 400 `VALIDATION_ERROR`, 404 `PRODUCT_NOT_FOUND`                                                                    |
| GET    | `/stock`                             | Units left for every product                                              | 200                                                                                                                     |
| GET    | `/stock/{productId}`                 | Units left for one product                                                | 200, 400 `VALIDATION_ERROR`, 404 `STOCK_NOT_FOUND`                                                                      |
| GET    | `/checkout/quote?productId&quantity` | Prices a purchase: product amount, base fee, delivery fee and total       | 200, 400 `VALIDATION_ERROR` or `INVALID_QUANTITY`, 404 `PRODUCT_NOT_FOUND`                                              |
| POST   | `/transactions`                      | Reserves the units and charges the card                                   | 201, 400 `VALIDATION_ERROR` or `INVALID_QUANTITY`, 404 `PRODUCT_NOT_FOUND`, 409 `OUT_OF_STOCK`, 429 `TOO_MANY_REQUESTS` |
| GET    | `/transactions/{id}`                 | Reads a transaction and asks the payment gateway for news while `PENDING` | 200, 400 `VALIDATION_ERROR`, 404 `TRANSACTION_NOT_FOUND`                                                                |
| POST   | `/payment-gateway/events`            | Webhook for status changes, checked with the events checksum. Idempotent. | 200, 401 `INVALID_EVENT_SIGNATURE`                                                                                      |

Every error has the same body. `code` is stable, so clients can branch on it:

```json
{
  "statusCode": 409,
  "code": "OUT_OF_STOCK",
  "message": "Product 4557ed2e-106d-4755-b46f-5903a2e77bff does not have enough units"
}
```

Besides the codes in the table, any endpoint can answer 413 `PAYLOAD_TOO_LARGE` (body over 100 kb), 429 `TOO_MANY_REQUESTS` (rate limit) and 500 `INTERNAL_ERROR`. An unexpected error never shows its details.

The full contract is in Swagger UI at https://d9tgt1jtfppaj.cloudfront.net/api/docs. The same OpenAPI document is committed in [`docs/openapi.json`](docs/openapi.json), and it can be imported in Postman (Import → File) to get a ready collection. It is generated without a database, from the same function that serves Swagger UI:

```sh
npm run openapi:export -w api
```

## Payment flow

The browser talks to the payment gateway only to tokenize the card. Everything that involves money happens in the API:

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant G as Payment gateway
    participant A as API
    participant D as PostgreSQL

    B->>G: Get the acceptance contracts (public key)
    B->>G: Tokenize the card (public key)
    G-->>B: Card token
    B->>A: GET /checkout/quote
    A-->>B: Product amount, fees and total
    B->>A: POST /transactions (card token, acceptances, delivery)
    A->>D: Upsert the customer by email
    A->>D: UPDATE stock SET available_units - 1 WHERE available_units >= 1
    alt No row changed
        A-->>B: 409 OUT_OF_STOCK
    else Unit reserved
        A->>D: INSERT transaction (PENDING)
        A->>A: Integrity signature, SHA-256 of reference, amount, currency and secret
        A->>G: Charge (private key, signature)
        G-->>A: Gateway id and status
        A-->>B: 201 with the transaction (PENDING)
    end
    loop Every 2 s while PENDING
        B->>A: GET /transactions/{id}
        A->>G: Ask for the status
        G-->>A: APPROVED, DECLINED, VOIDED or ERROR
        A->>D: UPDATE transactions SET status WHERE id = $1 AND status = PENDING
        alt This call won the settle and APPROVED
            A->>D: INSERT delivery
        else This call won the settle and not approved
            A->>D: Release the reserved unit
        else Another call settled it first
            A->>A: No effects
        end
        A-->>B: Transaction with its status
    end
    opt Webhook, built and tested
        G->>A: POST /payment-gateway/events (checksum)
        A->>D: Same atomic settle
    end
```

The settle is one `UPDATE ... WHERE status = 'PENDING'` that reports whether a row changed. Polling and the webhook can arrive at the same time, so only the caller that changes the row creates the delivery or releases the stock.

## Security (OWASP)

These are the measures, one per line:

- The card number never reaches our backend, because the browser tokenizes it with the payment gateway.
- The card token lives only in memory, and the card number, CVC and expiry stay in the form's local state.
- `localStorage` keeps an allow list of fields, and the app validates them again on load.
- The integrity signature is computed on the server, so the integrity secret never reaches the browser.
- The stock reservation and the settle are atomic SQL updates, so a product is never oversold and a unit is never released twice.
- Every body and query goes through a strict zod schema (unknown fields rejected, strings trimmed), and ids go through `ParseUUIDPipe`.
- helmet sets the API headers, and CloudFront adds a strict CSP, HSTS with `includeSubDomains`, `X-Frame-Options: DENY` and a Permissions-Policy.
- Rate limiting allows 120 requests a minute per client and 10 a minute on `POST /transactions`.
- The database and the load balancer are private: RDS sits in isolated subnets and the ALB only accepts CloudFront.
- The database URL and the payment gateway keys are in AWS Secrets Manager and reach the task as ECS secrets.
- Customers and deliveries have no public endpoints, because the API has no authentication (Broken Object Level Authorization).
- Mozilla HTTP Observatory rates the site [A+ (115/100), with 12 of 12 tests passed](https://developer.mozilla.org/en-US/observatory/analyze?host=d9tgt1jtfppaj.cloudfront.net).

## Testing

Jest runs every test in the repo, and coverage must stay above 80% in each workspace or `test:cov` fails. These are the real numbers from the last run:

| Workspace | Statements | Branches | Functions | Lines  | Suites | Tests |
| --------- | ---------- | -------- | --------- | ------ | ------ | ----- |
| `api`     | 99.04%     | 97.14%   | 100%      | 98.92% | 43     | 259   |
| `web`     | 98.2%      | 95.06%   | 98.46%    | 99.27% | 13     | 231   |
| `infra`   | 100%       | 100%     | 100%      | 100%   | 4      | 28    |
| API e2e   | n/a        | n/a      | n/a       | n/a    | 4      | 32    |

The API unit tests run the use cases against the in-memory repositories. The web tests use Testing Library and MSW and find elements by their UI text. The infra tests assert on the synthesized CloudFormation templates.

The e2e tests run the real app against PostgreSQL, with the same `configureApp` as production and a fake payment gateway. They cover:

- The products, stock, quote and transaction endpoints, with their error codes.
- 5 concurrent reservations of the last unit, where only one wins.
- 5 concurrent approvals of one transaction, which create exactly one delivery.
- 5 concurrent declines, which give the units back once.
- The webhook with a valid checksum, a repeated event and a wrong checksum.
- The health check, the helmet headers and the 429 of the checkout limit.

To run them, from the repo root:

```sh
npm test                          # unit tests of every workspace
npm run test:cov                  # the same with coverage
docker compose up -d db           # the e2e tests need Postgres
npm run db:migrate -w api && npm run db:seed -w api
npm run test:e2e -w api
```

## Run it locally

It needs Node 24.9 or newer (the version is in `.nvmrc`) and Docker. These are the steps, from the repo root:

1. To install the dependencies:

   ```sh
   npm ci
   ```

2. To start PostgreSQL:

   ```sh
   docker compose up -d
   ```

3. The env files come from the examples and are then filled in with the values. `DATABASE_URL` uses the credentials of the `db` service in `docker-compose.yml`, and the payment gateway values come from a sandbox account:

   ```sh
   cp apps/api/.env.example apps/api/.env
   cp apps/web/.env.example apps/web/.env.local
   ```

4. To apply the migrations and load the 4 seed products:

   ```sh
   npm run db:migrate -w api
   npm run db:seed -w api
   ```

5. To run the API and the web app, each in its own terminal:

   ```sh
   npm run start:dev -w api
   npm run dev -w web
   ```

With that, these URLs are up:

| What       | URL                            |
| ---------- | ------------------------------ |
| Web app    | http://localhost:5173          |
| API        | http://localhost:3000/api/v1   |
| Swagger UI | http://localhost:3000/api/docs |

The Vite dev server proxies `/api` to port 3000, so the browser only talks to port 5173.

## Deployment

Everything runs in AWS `us-east-2`, defined with CDK in `infra/`. CloudFront serves the SPA from a private S3 bucket and forwards `/api/*` to an internal load balancer through a VPC origin. The API runs as one Fargate task (ARM64), and PostgreSQL 17 runs on RDS in isolated subnets with no NAT gateway. [`infra/README.md`](infra/README.md) has the diagram, the cost (about $45 a month) and the first deploy step by step.

The pipeline has two workflows:

1. `.github/workflows/ci.yml` runs on every pull request and every push to `main`: lint, unit tests with coverage, the e2e tests against a `postgres:17` service, the three builds and `cdk synth`.
2. `.github/workflows/deploy.yml` runs after a green CI on `main`. It assumes the `orby-github-deploy` role through OIDC, runs `cdk deploy Orby` (which builds and pushes the API image), uploads the web build to S3 and invalidates CloudFront.

To remove everything, the three stacks are destroyed with:

```sh
npm run cdk -w infra -- destroy Orby OrbyPaymentGatewaySecret OrbyGithubOidc \
  -c paymentGatewayBaseUrl=<PAYMENT_GATEWAY_BASE_URL>
```

## AI-assisted workflow

I built this project with Claude Code, and this is how the work was split:

- I made the design decisions and wrote the core by hand: the `Result` type, the domain types, the ports, the use cases and their tests.
- Claude Code implemented the repetitive layers (infrastructure, UI and tests) from specific prompts. It followed the conventions in `CLAUDE.md`, which describes the architecture, the error format and the code style.
- I reviewed every change before committing it.

## Known limitations and next steps

These are the known gaps:

- The UI buys 1 unit at a time. The API already accepts 1 to 5 units (`MAX_UNITS_PER_PURCHASE`).
- There is no authentication, which is why customers and deliveries have no public endpoints.
- The webhook is built and tested, but the sandbox account is shared, so the deployed environment settles transactions by polling.
- Encrypted card tokenization (JWE) is a pending improvement.
- The evaluation environment puts cost before high availability: one Fargate task, a single-AZ database and in-memory rate limit counters.

## Credits

The product photos are from Unsplash:

- Laptop by [Andrey Matveev](https://unsplash.com/photos/PrVNgIj8DhQ)
- Headphones by [Kamran Abdullayev](https://unsplash.com/photos/TpDhqQCWY0s)
- Monitor by [Linus Mimietz](https://unsplash.com/photos/UzbvepPfb14)
- Keyboard by [Jay Zhang](https://unsplash.com/photos/U1I0IoQx3Yo)
