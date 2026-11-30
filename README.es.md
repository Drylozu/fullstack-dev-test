[English](README.md) | **Español**

# Tienda Orby

[![CI](https://github.com/Drylozu/fullstack-dev-test/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Drylozu/fullstack-dev-test/actions/workflows/ci.yml)

Orby es una tienda en línea pequeña con pago con tarjeta. El cliente elige un producto, paga con tarjeta a través de la pasarela de pagos y ve el resultado en pantalla. El repo es un monorepo con npm workspaces: una SPA en React 19 (`apps/web`), una API en NestJS 12 (`apps/api`) sobre PostgreSQL y la infraestructura de AWS como código CDK (`infra`). Está desplegado en AWS, y cada push a `main` pasa por CI y se despliega solo.

## Demo en vivo

La app corre en CloudFront, y la API sale por el mismo dominio:

- App: https://d9tgt1jtfppaj.cloudfront.net
- Swagger UI: https://d9tgt1jtfppaj.cloudfront.net/api/docs

La pasarela de pagos está en modo sandbox, así que no se mueve dinero real. Para probar, están estas tarjetas:

| Número de tarjeta            | Resultado |
| ---------------------------- | --------- |
| `4242 4242 4242 4242`        | Aprobada  |
| `4111 1111 1111 1111`        | Rechazada |
| Cualquier otro número válido | Error     |

Funciona con cualquier fecha de vencimiento futura y cualquier CVC de 3 dígitos.

## Capturas

Estos son los cinco pasos en un viewport de iPhone SE (375 × 667), tomados del sitio desplegado:

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/1-products.webp" width="150" alt="Cuadrícula de productos"><br>1. Productos</td>
    <td align="center"><img src="docs/screenshots/2-product.webp" width="150" alt="Detalle del producto con stock"><br>2. Producto</td>
    <td align="center"><img src="docs/screenshots/3-payment.webp" width="150" alt="Formulario de tarjeta y entrega"><br>3. Pago</td>
    <td align="center"><img src="docs/screenshots/4-summary.webp" width="150" alt="Resumen con el desglose"><br>4. Resumen</td>
    <td align="center"><img src="docs/screenshots/5-approved.webp" width="150" alt="Pago aprobado"><br>5. Resultado</td>
  </tr>
</table>

La misma cuadrícula en un escritorio de 1280 × 800:

<img src="docs/screenshots/0-desktop.webp" alt="Cuadrícula de productos en escritorio">

## El flujo de 5 pasos

El checkout tiene cinco pasos, y cada uno es una ruta o un diálogo:

1. **Productos** (`/`): la cuadrícula muestra cada producto con su precio y las unidades que quedan. El stock llega en una sola llamada a `GET /stock` en vez de una por tarjeta.
2. **Producto** (`/products/:productId`): la página de detalle muestra el stock y una barra de compra. El botón solo funciona mientras el producto tiene unidades.
3. **Pago**: un modal pide la tarjeta, las cuotas, los datos de entrega y las dos aceptaciones. El navegador tokeniza la tarjeta con la pasarela de pagos, así que el número nunca llega a nuestra API.
4. **Resumen**: una hoja inferior sobre la página del producto muestra la tarjeta, la dirección y la cotización de la API: el producto, una tarifa base de $3.000, un envío de $10.000 y el total. Al pagar se crea la transacción.
5. **Resultado** (`/checkout/result/:transactionId`): la página consulta la transacción cada 2 s mientras está en `PENDING`. Cuando llega a un estado final, muestra el resultado y vuelve al producto a los 10 s. Si sigue en `PENDING` después de 60 s, deja de consultar y muestra un botón para revisar de nuevo.

El progreso sobrevive a una recarga. Un listener middleware de Redux guarda en `localStorage` (`orby:checkout:v1`) una lista blanca de campos: el paso, el producto, los datos de entrega, las cuotas y la marca de la tarjeta con sus últimos 4 dígitos. Al cargar, la app valida esos datos otra vez, porque `localStorage` es una entrada no confiable. Si la página se recarga en el paso 3, el modal se abre de nuevo con los datos de entrega llenos. Si se recarga en el paso 4, el checkout vuelve al paso 3 y hay que escribir la tarjeta otra vez, porque el token de la tarjeta vive solo en memoria. La página de resultado no necesita almacenamiento, porque el id de la transacción está en la URL.

## Stack y decisiones

Cada elección tiene su razón al lado:

| Capa            | Elección                                       | Por qué                                                                                                                                    |
| --------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Frontend        | React 19 + Vite 8, SPA sin framework           | La tienda tiene 3 rutas y no necesita SEO, así que basta con un build estático en S3 y CloudFront, sin servidor.                           |
| Estado y datos  | Redux Toolkit + RTK Query                      | Un solo store para el estado del checkout y la caché de la API. RTK Query resuelve el polling, la caché y la invalidación del stock.       |
| Rutas           | React Router en modo declarativo               | `BrowserRouter`, `Routes` y `Route` alcanzan para 3 rutas. Los loaders de datos repetirían lo que ya hace RTK Query.                       |
| Estilos         | CSS Modules + design tokens, sin framework CSS | Clases con alcance local y un `tokens.css` con todos los colores, tamaños y espacios. Sin dependencias extra ni costo en runtime.          |
| Backend         | NestJS 12, CommonJS                            | La inyección de dependencias encaja con puertos y adaptadores. Con CommonJS, Jest corre el código sin transformar ESM.                     |
| Persistencia    | Drizzle ORM + PostgreSQL                       | SQL tipado sin consultas ocultas, así que los `UPDATE ... WHERE` atómicos quedan escritos tal como corren. Las migraciones van en el repo. |
| Validación      | zod con el soporte de Standard Schema de Nest  | Un mismo esquema valida el body y arma el esquema de Swagger.                                                                              |
| Tests           | Jest en todo el repo                           | Un solo runner y un mismo estilo de configuración para la API, la web y la infraestructura.                                                |
| Infraestructura | AWS CDK en TypeScript                          | La infraestructura es código en el mismo lenguaje, y sus plantillas tienen tests unitarios.                                                |
| CI/CD           | GitHub Actions con OIDC                        | Lint, tests y builds en cada pull request. El deploy usa credenciales de AWS de corta duración, así que el repo no guarda llaves de AWS.   |

## Arquitectura

El backend sigue una arquitectura hexagonal, y el flujo de negocio usa programación orientada a rieles (ROP).

### Arquitectura hexagonal

Cada módulo tiene un dominio, una capa de aplicación y sus adaptadores. La regla de dependencias es sencilla: `domain/` y `application/` nunca importan Nest HTTP, Drizzle ni nada de `infrastructure/`.

- **Puertos**: son clases abstractas en `domain/`, como `ProductRepository`, `StockRepository` y `PaymentGateway`. Nest usa la clase abstracta como token de inyección, así que un caso de uso depende del puerto directamente.
- **Adaptadores**: viven en `infrastructure/`. El módulo une cada puerto con su adaptador con `{ provide: ProductRepository, useClass: DrizzleProductRepository }`. Los tests unitarios usan los adaptadores en memoria en vez de mocks.
- **Controladores**: solo manejan HTTP. Validan la petición, llaman un caso de uso y convierten el resultado en un DTO de respuesta o en una excepción HTTP.

Los módulos son `health`, `products`, `stock`, `customers`, `deliveries` y `transactions`. `transactions` es dueño del checkout: los precios, el agregado `Transaction`, el puerto de la pasarela de pagos y su adaptador HTTP.

### Programación orientada a rieles

Los casos de uso devuelven un `Result` en vez de lanzar excepciones para los fallos esperados. El tipo compartido está en `apps/api/src/shared/result.ts`, con `ok`, `err`, `map`, `mapError`, `andThen`, `andThenAsync` y `fromNullable`. Los errores son objetos planos con un discriminante `type` en SCREAMING_SNAKE_CASE, y los arma una función como `productNotFound(productId)`.

Este es `CreateTransactionUseCase.execute`. Cada paso corre solo si el anterior salió bien:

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

Los controladores convierten cada error a HTTP con un `switch` sobre `error.type` que termina en un chequeo `never`. Un tipo de error nuevo no compila hasta que tiene su caso.

### Estructura de carpetas

Un módulo del backend, `apps/api/src/modules/transactions/`:

```
transactions/
├── domain/                  # Transaction, precios, errores, puertos TransactionRepository y PaymentGateway
├── application/             # Casos de uso de cotizar, crear, consultar y cerrar, y el manejo de eventos de pago
├── infrastructure/
│   ├── http/                # Controladores, esquemas zod de las peticiones, DTOs de respuesta
│   ├── payment-gateway/     # HttpPaymentGateway, firma de integridad, checksum de eventos, FakePaymentGateway
│   └── persistence/         # Esquema de Drizzle, mapper, repositorios de Drizzle y en memoria
├── testing/                 # Specs y builders como aTransaction()
└── transactions.module.ts   # Une cada puerto con su adaptador
```

Una feature del frontend, `apps/web/src/features/checkout/`:

```
checkout/
├── api/          # checkoutApi (nuestra API), paymentGatewayApi (tokenización) y el polling de la transacción
├── components/   # PaymentModal, PaymentSummary, PaymentResult, MaskedCard
├── domain/       # Validadores puros de tarjeta, entrega y formulario
├── pages/        # PaymentResultPage
└── state/        # checkoutSlice y la persistencia en localStorage
```

## Modelo de datos

El esquema tiene cinco tablas. Cada esquema de Drizzle vive en el módulo dueño de la tabla (`*.schema.ts`), y las migraciones están en `apps/api/drizzle/`:

```mermaid
erDiagram
    products ||--|| stock : "tiene"
    products ||--o{ transactions : "se compra en"
    customers ||--o{ transactions : "paga"
    transactions ||--o| deliveries : "crea al aprobarse"
    products ||--o{ deliveries : "se envía en"
    customers ||--o{ deliveries : "recibe"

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
        integer total_in_cents "CHECK = suma de los tres, > 0"
        char(3) currency "CHECK = COP"
        integer installments "CHECK IN 1,2,3,6,12,24,36"
        text card_brand "CHECK IN visa, mastercard"
        char(4) card_last_four "CHECK 4 dígitos"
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

Algunos detalles importan:

- El dinero se guarda en centavos como entero, así que ningún monto pasa por punto flotante.
- `transactions` copia el nombre del producto, los montos y la dirección de entrega, porque el registro debe guardar lo que el cliente pagó aunque el producto cambie después.
- `transactions.status` tiene un índice, y `deliveries.transaction_id` es único como segunda barrera contra dos entregas para un mismo pago.
- `customers.email` es único, y el checkout hace upsert del cliente por email.

## API

La API vive bajo `/api/v1`. Estos son los endpoints:

| Método | Path                                 | Descripción                                                                       | Códigos de estado                                                                                                      |
| ------ | ------------------------------------ | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| GET    | `/health`                            | Chequeo de vida con un `select 1`, lo usa el load balancer                        | 200, 503 `DATABASE_UNREACHABLE`                                                                                        |
| GET    | `/products`                          | Lista los productos                                                               | 200                                                                                                                    |
| GET    | `/products/{id}`                     | Devuelve un producto                                                              | 200, 400 `VALIDATION_ERROR`, 404 `PRODUCT_NOT_FOUND`                                                                   |
| GET    | `/stock`                             | Unidades disponibles de todos los productos                                       | 200                                                                                                                    |
| GET    | `/stock/{productId}`                 | Unidades disponibles de un producto                                               | 200, 400 `VALIDATION_ERROR`, 404 `STOCK_NOT_FOUND`                                                                     |
| GET    | `/checkout/quote?productId&quantity` | Cotiza una compra: monto del producto, tarifa base, envío y total                 | 200, 400 `VALIDATION_ERROR` o `INVALID_QUANTITY`, 404 `PRODUCT_NOT_FOUND`                                              |
| POST   | `/transactions`                      | Reserva las unidades y cobra la tarjeta                                           | 201, 400 `VALIDATION_ERROR` o `INVALID_QUANTITY`, 404 `PRODUCT_NOT_FOUND`, 409 `OUT_OF_STOCK`, 429 `TOO_MANY_REQUESTS` |
| GET    | `/transactions/{id}`                 | Lee una transacción y, mientras está en `PENDING`, consulta la pasarela           | 200, 400 `VALIDATION_ERROR`, 404 `TRANSACTION_NOT_FOUND`                                                               |
| POST   | `/payment-gateway/events`            | Webhook de cambios de estado, verificado con el checksum de eventos. Idempotente. | 200, 401 `INVALID_EVENT_SIGNATURE`                                                                                     |

Todos los errores tienen el mismo body. `code` es estable, así que el cliente puede decidir con él:

```json
{
  "statusCode": 409,
  "code": "OUT_OF_STOCK",
  "message": "Product 4557ed2e-106d-4755-b46f-5903a2e77bff does not have enough units"
}
```

Además de los códigos de la tabla, cualquier endpoint puede responder 413 `PAYLOAD_TOO_LARGE` (body de más de 100 kb), 429 `TOO_MANY_REQUESTS` (límite de peticiones) y 500 `INTERNAL_ERROR`. Un error inesperado nunca muestra sus detalles.

El contrato completo está en Swagger UI, en https://d9tgt1jtfppaj.cloudfront.net/api/docs. El mismo documento OpenAPI está en el repo en [`docs/openapi.json`](docs/openapi.json), y se puede importar en Postman (Import → File) para tener la colección lista. Se genera sin base de datos, con la misma función que sirve Swagger UI:

```sh
npm run openapi:export -w api
```

## Flujo de pago

El navegador habla con la pasarela de pagos solo para tokenizar la tarjeta. Todo lo que tiene que ver con dinero pasa en la API:

```mermaid
sequenceDiagram
    autonumber
    participant B as Navegador
    participant G as Pasarela de pagos
    participant A as API
    participant D as PostgreSQL

    B->>G: Pide los contratos de aceptación (llave pública)
    B->>G: Tokeniza la tarjeta (llave pública)
    G-->>B: Token de la tarjeta
    B->>A: GET /checkout/quote
    A-->>B: Monto del producto, tarifas y total
    B->>A: POST /transactions (token, aceptaciones, entrega)
    A->>D: Upsert del cliente por email
    A->>D: UPDATE stock SET available_units - 1 WHERE available_units >= 1
    alt Ninguna fila cambió
        A-->>B: 409 OUT_OF_STOCK
    else Unidad reservada
        A->>D: INSERT transaction (PENDING)
        A->>A: Firma de integridad, SHA-256 de referencia, monto, moneda y secreto
        A->>G: Cobro (llave privada, firma)
        G-->>A: Id de la pasarela y estado
        A-->>B: 201 con la transacción (PENDING)
    end
    loop Cada 2 s mientras está en PENDING
        B->>A: GET /transactions/{id}
        A->>G: Pregunta el estado
        G-->>A: APPROVED, DECLINED, VOIDED o ERROR
        A->>D: UPDATE transactions SET status WHERE id = $1 AND status = PENDING
        alt Esta llamada ganó el cierre y quedó APPROVED
            A->>D: INSERT delivery
        else Esta llamada ganó el cierre y no quedó aprobada
            A->>D: Libera la unidad reservada
        else Otra llamada cerró primero
            A->>A: Sin efectos
        end
        A-->>B: Transacción con su estado
    end
    opt Webhook, construido y con tests
        G->>A: POST /payment-gateway/events (checksum)
        A->>D: El mismo cierre atómico
    end
```

El cierre (settle) es un solo `UPDATE ... WHERE status = 'PENDING'` que dice si cambió una fila. El polling y el webhook pueden llegar al mismo tiempo, así que solo la llamada que cambia la fila crea la entrega o libera el stock.

## Seguridad (OWASP)

Estas son las medidas, una por línea:

- El número de la tarjeta nunca llega a nuestro backend, porque el navegador lo tokeniza con la pasarela de pagos.
- El token de la tarjeta vive solo en memoria, y el número, el CVC y el vencimiento se quedan en el estado local del formulario.
- `localStorage` guarda una lista blanca de campos, y la app los valida otra vez al cargar.
- La firma de integridad se calcula en el servidor, así que el secreto de integridad nunca llega al navegador.
- La reserva de stock y el cierre son updates atómicos en SQL, así que no se vende de más ni se libera una unidad dos veces.
- Cada body y cada query pasan por un esquema zod estricto (rechaza campos desconocidos y recorta los textos), y los ids pasan por `ParseUUIDPipe`.
- helmet pone los headers de la API, y CloudFront agrega una CSP estricta, HSTS con `includeSubDomains`, `X-Frame-Options: DENY` y una Permissions-Policy.
- El rate limiting permite 120 peticiones por minuto por cliente y 10 por minuto en `POST /transactions`.
- La base de datos y el load balancer son privados: RDS está en subredes aisladas y el ALB solo acepta a CloudFront.
- La URL de la base de datos y las llaves de la pasarela están en AWS Secrets Manager y llegan a la tarea como secretos de ECS.
- Clientes y entregas no tienen endpoints públicos, porque la API no tiene autenticación (Broken Object Level Authorization).
- Mozilla HTTP Observatory le da al sitio [A+ (115/100), con 12 de 12 pruebas aprobadas](https://developer.mozilla.org/en-US/observatory/analyze?host=d9tgt1jtfppaj.cloudfront.net).

## Tests

Jest corre todos los tests del repo, y la cobertura debe quedar por encima del 80% en cada workspace o `test:cov` falla. Estos son los números reales de la última corrida:

| Workspace     | Statements | Branches | Functions | Lines  | Suites | Tests |
| ------------- | ---------- | -------- | --------- | ------ | ------ | ----- |
| `api`         | 99,04%     | 97,14%   | 100%      | 98,92% | 43     | 259   |
| `web`         | 98,2%      | 95,06%   | 98,46%    | 99,27% | 13     | 231   |
| `infra`       | 100%       | 100%     | 100%      | 100%   | 4      | 28    |
| e2e de la API | n/a        | n/a      | n/a       | n/a    | 4      | 32    |

Los tests unitarios de la API prueban los casos de uso con los repositorios en memoria. Los de la web usan Testing Library y MSW y buscan los elementos por su texto en la UI. Los de infra revisan las plantillas de CloudFormation que genera CDK.

Los e2e corren la app real contra PostgreSQL, con el mismo `configureApp` de producción y una pasarela de pagos falsa. Cubren:

- Los endpoints de productos, stock, cotización y transacciones, con sus códigos de error.
- 5 reservas concurrentes de la última unidad, donde solo una gana.
- 5 aprobaciones concurrentes de una transacción, que crean exactamente una entrega.
- 5 rechazos concurrentes, que devuelven las unidades una sola vez.
- El webhook con un checksum válido, un evento repetido y un checksum inválido.
- El health check, los headers de helmet y el 429 del límite del checkout.

Para ejecutarlos, desde la raíz del repo:

```sh
npm test                          # tests unitarios de todos los workspaces
npm run test:cov                  # lo mismo, con cobertura
docker compose up -d db           # los e2e necesitan Postgres
npm run db:migrate -w api && npm run db:seed -w api
npm run test:e2e -w api
```

## Correrlo en local

Hace falta Node 24.9 o más reciente (la versión está en `.nvmrc`) y Docker. Estos son los pasos, desde la raíz del repo:

1. Para instalar las dependencias:

   ```sh
   npm ci
   ```

2. Para arrancar PostgreSQL:

   ```sh
   docker compose up -d
   ```

3. Los archivos de entorno salen de los ejemplos y después se llenan con los valores. `DATABASE_URL` usa las credenciales del servicio `db` de `docker-compose.yml`, y los valores de la pasarela de pagos salen de una cuenta de sandbox:

   ```sh
   cp apps/api/.env.example apps/api/.env
   cp apps/web/.env.example apps/web/.env.local
   ```

4. Para aplicar las migraciones y cargar los 4 productos de prueba:

   ```sh
   npm run db:migrate -w api
   npm run db:seed -w api
   ```

5. Para correr la API y la web, cada una en su terminal:

   ```sh
   npm run start:dev -w api
   npm run dev -w web
   ```

Con eso quedan estas URLs:

| Qué        | URL                            |
| ---------- | ------------------------------ |
| Web        | http://localhost:5173          |
| API        | http://localhost:3000/api/v1   |
| Swagger UI | http://localhost:3000/api/docs |

El servidor de Vite hace proxy de `/api` al puerto 3000, así que el navegador solo habla con el puerto 5173.

## Despliegue

Todo corre en AWS `us-east-2`, definido con CDK en `infra/`. CloudFront sirve la SPA desde un bucket S3 privado y manda `/api/*` a un load balancer interno a través de un VPC origin. La API corre en una tarea de Fargate (ARM64), y PostgreSQL 17 corre en RDS en subredes aisladas, sin NAT gateway. En [`infra/README.md`](infra/README.md) están el diagrama, el costo (unos USD 45 al mes) y el primer despliegue paso a paso.

El pipeline tiene dos workflows:

1. `.github/workflows/ci.yml` corre en cada pull request y en cada push a `main`: lint, tests unitarios con cobertura, los e2e contra un servicio `postgres:17`, los tres builds y `cdk synth`.
2. `.github/workflows/deploy.yml` corre después de un CI en verde sobre `main`. Asume el rol `orby-github-deploy` por OIDC, corre `cdk deploy Orby` (que construye y sube la imagen de la API), sube el build de la web a S3 e invalida CloudFront.

Para borrar todo, se destruyen los tres stacks:

```sh
npm run cdk -w infra -- destroy Orby OrbyPaymentGatewaySecret OrbyGithubOidc \
  -c paymentGatewayBaseUrl=<PAYMENT_GATEWAY_BASE_URL>
```

## Trabajo asistido con IA

Armé este proyecto con Claude Code, y el trabajo se repartió así:

- Yo tomé las decisiones de diseño y escribí a mano el núcleo: el tipo `Result`, los tipos de dominio, los puertos, los casos de uso y sus tests.
- Claude Code implementó las capas repetitivas (infraestructura, UI y tests) a partir de prompts puntuales. Siguió las convenciones de `CLAUDE.md`, que describe la arquitectura, el formato de errores y el estilo de código.
- Revisé cada cambio antes de hacer commit.

## Limitaciones conocidas y próximos pasos

Estos son los pendientes conocidos:

- La UI compra 1 unidad a la vez. La API ya acepta de 1 a 5 unidades (`MAX_UNITS_PER_PURCHASE`).
- No hay autenticación, y por eso clientes y entregas no tienen endpoints públicos.
- El webhook está construido y probado, pero la cuenta de sandbox es compartida, así que el ambiente desplegado cierra las transacciones por polling.
- La tokenización cifrada de la tarjeta (JWE) queda como mejora pendiente.
- El ambiente de evaluación pone el costo por encima de la alta disponibilidad: una sola tarea de Fargate, una base de datos en una sola AZ y contadores de rate limit en memoria.

## Créditos

Las fotos de los productos son de Unsplash:

- Portátil, de [Andrey Matveev](https://unsplash.com/photos/PrVNgIj8DhQ)
- Audífonos, de [Kamran Abdullayev](https://unsplash.com/photos/TpDhqQCWY0s)
- Monitor, de [Linus Mimietz](https://unsplash.com/photos/UzbvepPfb14)
- Teclado, de [Jay Zhang](https://unsplash.com/photos/U1I0IoQx3Yo)
