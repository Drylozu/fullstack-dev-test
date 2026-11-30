# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Monorepo

npm workspaces with two apps under `apps/`:

- `apps/api`: NestJS 12 backend (CommonJS, TypeScript, `nodenext` resolution). Listens on `PORT`, 3000 by default. Postgres runs from the root `docker-compose.yml`; Drizzle ORM and `pg` are installed but not wired up yet. `apps/api/CLAUDE.md` loads `apps/api/AGENTS.md`, which covers Nest 12 specifics and first-party packages. Read it before adding backend dependencies.
- `apps/web`: React 19 + Vite 8 frontend (ESM). The dev server runs on port 5173. Redux Toolkit and react-redux are installed, but no store is wired up yet.

The web app doesn't call the API yet, and Vite has no proxy configured.

Dependencies install only into the root `node_modules`. Workspaces have none of their own, which is why `apps/web/vite.config.ts` points `cacheDir` there. Add packages from the root with `npm install <pkg> -w api` or `-w web`. New install scripts must be allowed in `allowScripts` in the root `package.json`.

## Commands

Run everything from the repo root.

| Task | Command |
| --- | --- |
| Postgres for local dev | `docker compose up -d db` |
| API dev server (watch) | `npm run start:dev -w api` |
| Web dev server | `npm run dev -w web` |
| All unit tests | `npm test` |
| Coverage, all apps | `npm run test:cov` |
| API e2e tests | `npm run test:e2e -w api` |
| One test file | `npm test -w api -- src/app.controller.spec.ts` |
| One test by name | `npm test -w web -- src/App.test.tsx -t "renders the heading"` |
| Lint | `npm run lint --workspaces` (or `-w api` / `-w web`) |
| Format | `npm run format --workspaces` (or `-w api` / `-w web`) |
| Build and typecheck | `npm run build -w api`, `npm run build -w web` (`tsc -b && vite build`) |

Run API tests through the npm scripts, not `npx jest`. The scripts set `NODE_OPTIONS=--experimental-vm-modules`, which Jest needs because Nest's packages are ESM only.

## Testing

Jest is the only test runner. Don't add Vitest, even though the web app uses Vite.

Coverage must stay above 80% in both apps; test:cov fails below that.

- API: unit tests are `*.spec.ts` files run by ts-jest in a node environment. Shared code keeps its spec next to it (`src/shared/result.spec.ts`). Feature modules keep their specs and test builders (such as `aProduct()`) in `src/modules/<module>/testing/`, and test use cases against the in-memory repositories in `infrastructure/persistence/` instead of mocks. E2E tests live in `apps/api/test/*.e2e-spec.ts` and use their own config, `test/jest-e2e.json`. Path aliases are read from `tsconfig.json` by `jest.config.ts`, so they aren't duplicated.
- Web: tests sit next to the code as `*.test.tsx` (@swc/jest, jsdom, Testing Library). `src/test/setup.ts` loads jest-dom matchers. CSS imports map to `identity-obj-proxy`, and image imports map to `__mocks__/fileMock.cjs`.

## Backend architecture

- Controllers only handle HTTP: they read the request, call a use case, and turn its result into a response or an HTTP exception. Business logic never lives in controllers.
- Feature modules live in `src/modules/<module>/`, split into `domain/` (entities, error types, repository ports as abstract classes), `application/` (use cases), `infrastructure/` (adapters such as repositories) and `testing/`.
- Use cases return a `Result` (railway-oriented programming). Expected failures come back as the error side of the `Result`, not as thrown exceptions. The shared `Result` type and its helpers (`ok`, `err`, `map`, `andThen`, `fromNullable`...) live in `src/shared/result.ts`. Reuse them instead of making one per module.
- `AppController` and `AppService` are template samples, not a pattern to copy.

## Code style

- Code explains itself through clear names for variables, functions and types.
- Comments are one line and only appear when they must: the why behind a decision, a workaround, or an external constraint. No comments that restate the code, and no boilerplate JSDoc.
- Both apps format with Prettier using the root `.prettierrc` (`singleQuote`, `trailingComma: all`, `printWidth: 100`). Linting uses oxlint in both apps. The API runs it type-aware, with `no-floating-promises` set to error.

## Secrets

Never commit secrets. `.gitignore` excludes every `.env*` file except `.env.example`, which is the reference for environment variables. The API's is `apps/api/.env.example`.
