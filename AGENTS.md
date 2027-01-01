# AGENTS.md

This file provides guidance to AI coding agents working in the `niwa` monorepo ("A garden of code, collection of Hendra Sadewa's personal web products").

## Repository Overview & Architecture

`niwa` is a TypeScript & pnpm workspace monorepo targeting Cloudflare Workers, D1, R2, and Static Assets across all products, supported by shared workspace packages.

### Workspace Structure

#### Backend APIs (`apps/*-api` — Hono v4 + Drizzle ORM + Cloudflare D1)

- **`apps/auth-api` (`@niwa/auth-api`, Worker: `niwa-auth-api`, dev port `8788`)**
  - Reference implementation of the canonical Niwa layered API architecture.
  - Standalone Identity Provider (IdP), ES256 JWKS JWT issuer, SSO sessions (`__Host-niwa_session`), Passkeys/WebAuthn, email verification, and multi-app RBAC/ACL service.
- **`apps/pustaka-api` (`@niwa/pustaka-api`, Worker: `niwa-pustaka-api`, dev port `8787`)**
  - Personal/household library, shared libraries/invites, reading lists, reading progress, and book reviews API backed by D1 + R2 (`BUCKET`) + `@niwa/auth/server` + `@niwa/api-core`.
- **`apps/blog-api` (`@niwa/blog-api`, Worker: `niwa-blog-api`, dev port `8791`)**
  - Personal ATProto (`standard.site`) blogging API (private D1 drafts, R2 inline media & PDS JSON cache, authenticated `site.standard.publication`/`document` & `app.bsky.feed.post` publisher) backed by D1 + R2 (`BUCKET`) + `@niwa/auth/server` + `@niwa/api-core`.
- **`apps/toko-api` (`@niwa/toko-api`, Worker: `niwa-toko-api`, dev port `8792`)**
  - Multi-tenant micro-ecommerce platform API (stores, ready-stock & pre-order catalog with historical price/COGS log, quota-bound pre-order batches with DP + settlement, vouchers & item discounts, guest checkout & tracking, manual payment verification, sales/margin reporting) backed by D1 (`toko-db`) + R2 (`BUCKET`) + `@niwa/auth/server` + `@niwa/api-core`.
- **`apps/web-api` (`@niwa/web-api`, Worker: `niwa-web-api`, dev port `8790`)**
  - Personal website API (`api.hendrasadewa.com`), currently a minimal stub deferred until domain endpoints are designed.

#### Frontend Archetype A — Next.js 16 App Router + OpenNext (`@opennextjs/cloudflare`)

Used for SEO/SSR product web apps:
- **`apps/web` (`@niwa/web`, Worker: `niwa-web`, dev port `3000`)** — Personal website (`https://hendrasadewa.com`).
- **`apps/pustaka-web` (`@niwa/pustaka-web`, Worker: `niwa-pustaka-web`, dev port `3001`)** — Pustaka library web app (`https://pustaka.hendrasadewa.com`).
- **`apps/blog-web` (`@niwa/blog-web`, Worker: `niwa-blog-web`, dev port `3004`)** — Personal ATProto (`standard.site`) semi-micro-blogging web app & Markdown Studio (`https://blog.hendrasadewa.com`).
- **`apps/toko-web` (`@niwa/toko-web`, Worker: `niwa-toko-web`, dev port `3005`)** — Multi-tenant micro-ecommerce storefront microsites, guest checkout/order tracking, and seller admin dashboard (`https://toko.hendrasadewa.com`).

*(Note: Next.js 16 includes agent rules inside each Next.js app's `AGENTS.md`—consult `apps/<app>/node_modules/next/dist/docs/` for Next.js 16 API changes.)*

#### Frontend Archetype B — Vite 8 + React Router v8 SPAs (Cloudflare Static Assets)

Used for lightweight client-only portals and interactive experiments (`not_found_handling: "single-page-application"`):
- **`apps/auth-web` (`@niwa/auth-web`, Worker: `niwa-auth-web`)** — Hosted Niwa Identity Provider portal (`https://auth.hendrasadewa.com`).
- **`apps/labs` (`@niwa/labs`, Worker: `niwa-labs`)** — Interactive experiments, demos, and design-token showcase (`https://labs.hendrasadewa.com`).

#### Shared Packages (`packages/*`)

- **`packages/api-core` (`@niwa/api-core`)** — Shared Hono v4 / Zod v4 backend primitives: `AppError`, `CommonErrors`, `errorHandler`, `notFoundHandler`, `validate()`, `createDbMiddleware()`, `createRbacMiddlewares()`, and `createOriginCorsMiddleware()`.
- **`packages/auth` (`@niwa/auth`)** — Shared SSO client (`./client`), React provider/hooks (`./react`), ES256 JWKS verifier (`./server`), and JWT types (`./types`).
- **`packages/api-client` (`@niwa/api-client`)** — Shared typed Fetch API client (`createApiClient`, `ApiError`, automatic 401 refresh-retry).
- **`packages/blog` (`@niwa/blog`)** — Pure TypeScript functional DDD domain model for Niwa Blog drafts & publishing invariants (`domain/{shared,drafts}`), consumed by `apps/blog-api`.
- **`packages/media` (`@niwa/media`)** — Shared client-side image compression (`compressImage`) converting uploads to WebP before R2 storage.
- **`packages/oauth` (`@niwa/oauth`)** — Pure TypeScript functional DDD domain model for Niwa Identity Provider, SSO, Passkeys, and Multi-App RBAC (`domain/{shared,identity,sessions,sso,passkeys,rbac}`), consumed by `apps/auth-api` via Drizzle and WebCrypto/WebAuthn adapters.
- **`packages/pustaka` (`@niwa/pustaka`)** — Pure TypeScript functional DDD domain model for Pustaka libraries, invites, catalog, and reading tracking (`domain/{shared,libraries,catalog,reading}`), consumed by `apps/pustaka-api`.
- **`packages/sqlite-wasm` (`@niwa/sqlite-wasm`)** — Browser-side SQLite WASM wrapper for local-first experiments (used in `apps/labs`).
- **`packages/toko` (`@niwa/toko`)** — Reference pure TypeScript functional DDD domain model for Toko (`domain/{shared,products,promotions,preorder-batches,cart,orders,shipping}`), consumed by `apps/toko-api` via Drizzle repository adapters.
- **`packages/ui` (`@niwa/ui`)** — Shared design tokens and React 19 UI library (consumed as source TypeScript):
  - `@niwa/ui/styles/tokens.css` & `@niwa/ui/tokens` — Calm botanical design tokens & brand themes
  - `@niwa/ui/components` — Lightweight, zero-Radix core primitives (`Button`, `Card`, `DataTable`, `BottomNav`, `PageHeader`, `Spinner`, `ColorSchemeToggle`, etc.)
  - `@niwa/ui/primitives` — Shared Radix UI / interactive compound primitives (`Dialog`, `DropdownMenu`, `Select`, `Form`, `Table`, `Toast`, `Toaster`, `Input`, `Label`, `Badge`, `Button`, `Card`, `Textarea`, `Progress`, `Skeleton`)
  - `@niwa/ui/templates` — Universal page/app shells and layouts (`AppShell`, `SidebarShell`, `WorkbenchShell`, `AppHeader`, `AppFooter`, `HeroSection`, `AuthCardLayout`, `DetailSplitLayout`, `SettingsLayout`, `FilterToolbar`, `StatCard`, `UserMenu`, etc.)
  - `@niwa/ui/hooks` — Shared React hooks (`useToast`, `toast`)
  - `@niwa/ui/utils` — `cn()` (`clsx` + `tailwind-merge`)
  - `@niwa/ui/types` — Shared UI types
- **`packages/validators/{auth,blog,pustaka,toko}` (`@niwa/*-validators`)** — Domain Zod v4 validation schemas shared across each API and frontend.

---

## Package Management & Commands

- **Package Manager**: `pnpm@10.32.1`
- **Workspace & Catalogs**: Root `pnpm-workspace.yaml` covers `apps/*`, `packages/*`, and `packages/validators/*`, and defines shared `catalog:` / `catalogs:` version ranges. Always prefer `"catalog:"` for shared dependencies and never commit nested `pnpm-lock.yaml` or `pnpm-workspace.yaml` inside sub-apps.

### Root Commands (`package.json`)

```bash
pnpm dev:web          # @niwa/web (Next.js, port 3000)
pnpm dev:pustaka-web  # @niwa/pustaka-web (Next.js, port 3001)
pnpm dev:blog-web     # @niwa/blog-web (Next.js, port 3004)
pnpm dev:toko-web     # @niwa/toko-web (Next.js, port 3005)
pnpm dev:auth-web     # @niwa/auth-web (Vite SPA)
pnpm dev:labs         # @niwa/labs (Vite SPA)
pnpm dev:pustaka      # @niwa/pustaka-api (Wrangler, port 8787)
pnpm dev:auth         # @niwa/auth-api (Wrangler, port 8788)
pnpm dev:api          # @niwa/web-api (Wrangler, port 8790)
pnpm dev:blog         # @niwa/blog-api (Wrangler, port 8791)
pnpm dev:toko         # @niwa/toko-api (Wrangler, port 8792)
pnpm typecheck        # Run typecheck across all workspace packages
pnpm build            # Run build across all workspace packages
pnpm deploy:<app>     # Deploy individual apps via Wrangler / OpenNext
```

### Per-App Commands

- **Next.js apps (`web`, `pustaka-web`, `blog-web`, `toko-web`)**: `pnpm dev`, `pnpm build`, `pnpm typecheck`, `pnpm lint`, `pnpm preview`, `pnpm deploy`
- **Vite SPA apps (`auth-web`, `labs`)**: `pnpm dev`, `pnpm build`, `pnpm typecheck`, `pnpm preview`, `pnpm deploy` (`pnpm lint` in `labs`)
- **Backend APIs (`auth-api`, `pustaka-api`, `blog-api`, `toko-api`, `web-api`)**: `pnpm dev`, `pnpm typecheck`, `pnpm test` (where application use-case tests exist), `pnpm deploy`, `pnpm db:generate`, `pnpm db:migrate:local`, `pnpm db:migrate:remote`
- **DDD Domain Packages (`packages/{blog,oauth,pustaka,toko}`)**: `pnpm --filter @niwa/<pkg> test`, `pnpm --filter @niwa/<pkg> typecheck`

---

## Conventions & Guidelines

1. **Naming & Config Standardization**:
   - New products must follow `apps/<product>-api` (`@niwa/<product>-api`) and `apps/<product>-web` (`@niwa/<product>-web`), with shared schemas in `packages/validators/<product>` (`@niwa/<product>-validators`).
   - All Cloudflare apps use **`wrangler.jsonc`** (not `wrangler.toml`).
   - Per-app agent context lives in `AGENTS.md` (preserving the Next.js `<!-- BEGIN:nextjs-agent-rules -->` block in Next.js apps).
2. **TypeScript**:
   - Base compiler options live in [`tsconfig.base.json`](./tsconfig.base.json) (`strict: true`, `noUncheckedIndexedAccess: true`, `moduleResolution: "Bundler"`).
   - Path alias `@/*` maps to `./src/*` inside Next.js apps.
   - Every active app and package must expose a `typecheck` script so root `pnpm typecheck` and GitHub Actions validate it.
3. **Styling & Shared UI (`@niwa/ui`)**:
   - All frontends use **Tailwind CSS v4** (`@import "tailwindcss";` + `@import "@niwa/ui/styles/tokens.css";`). Avoid legacy Tailwind v3 config patterns.
   - **Do not duplicate shadcn `components/ui/*` files inside apps.** Consume shared Radix/interactive primitives from `@niwa/ui/primitives`, lightweight components from `@niwa/ui/components`, and `useToast`/`toast` from `@niwa/ui/hooks`. Add new shared primitives to `packages/ui` instead of copying them into apps.
4. **Database & API Architecture (`apps/*-api`)**:
   - All Cloudflare Workers APIs follow the canonical **Hono v4 + Drizzle + D1** layered architecture (`apps/auth-api` is the reference implementation) built on **`@niwa/api-core`**:
     - **Standard `src/` layout**: `types/`, `db/`, `errors/` (domain catalogs re-exporting `@niwa/api-core/errors`), `middlewares/` (`db.ts`, `auth.ts`, `rbac.ts`), `validators/` (re-exporting `validate` from `@niwa/api-core/validators` + `@niwa/*-validators`), `repositories/`, `services/`, `routes/` (split by sub-resources), and `utils/`.
     - **Strict one-way dependencies**: `routes` → `services` → `repositories` → `db` (`utils` has zero DB/Hono imports; `services` has zero Hono/Drizzle imports; `routes` has zero Drizzle imports).
     - **Shared Core & Security**: Reuse `AppError`, `CommonErrors`, `errorHandler`, `notFoundHandler`, `validate()`, `createDbMiddleware()`, `createRbacMiddlewares()`, and `createOriginCorsMiddleware()` from `@niwa/api-core`. Configure `ALLOWED_ORIGINS` in `wrangler.jsonc` instead of open `cors()`.
     - **Dependency Injection**: Instantiate Drizzle per request via `middlewares/db.ts` and wire repos/services lazily inside per-route factory helpers (`getXService(c)`).
     - **D1 Migrations & Atomicity**: Define tables in `src/db/schema.ts`, generate migrations with `pnpm db:generate` (never hand-edit SQL), and use `db.batch([...])` instead of `db.transaction(...)`.
     - **Detailed Guide & Templates**: Activate the **`niwa-api-architecture`** skill (`.agents/skills/niwa-api-architecture/SKILL.md`) before reading, adding, or refactoring any `apps/*-api` service.
5. **Domain-Driven Design (DDD) Standard for New Features (Pragmatic DDD: Domain in `packages/<product>`, Application Layer in `apps/<product>-api`)**:
   - Whenever adding new business logic or a new product feature with domain invariants, state machines, or multi-step write workflows, split responsibilities cleanly across **one pure Domain Layer** and **one Application Layer** (never maintain duplicate application layers in both the package and the app):
     - **Pure Domain Layer (`packages/<product>/domain/<context>/`)**: Zero Hono, Drizzle, Zod, or Cloudflare imports (`packages/toko` is the canonical reference). Do **not** place an `application/` directory inside `packages/<product>`. Organize each bounded context by DDD building block:
       - `entities/` — Aggregate Roots & Child Entities (`readonly` interfaces + `Object.freeze(...)` + pure behavior functions). All mutations to child entities must go through the Aggregate Root.
       - `value-objects/` — Immutable, identity-less values with validation invariants and value equality (shared VOs like `Money` and `DateWindow` live in `domain/shared/value-objects/`).
       - `repositories/` — Repository Port interfaces speaking strictly in Domain Entities (`findById`, `save`, `deleteById`).
       - `errors.ts` — Typed domain error classes with explicit error codes (never HTTP status codes).
       - `index.ts` — Public barrel encapsulating aggregate internals (do not export child-entity mutators directly).
     - **Cross-Aggregate Rule**: Aggregates must reference other Aggregates **by ID only** (e.g., `CartItem` holds `productId`/`variantId`, `Shipment` holds `orderId`), never by embedding another Aggregate object.
     - **Single Application Layer (`apps/<product>-api/src/services/`)**: Owned by the API app—this is the **only** application layer. It handles:
       - **Write Use Cases**: Orchestrate **Load → Call Domain → Save** (never trust client-sent prices/stock), tenant/ownership authorization, D1 `db.batch([...])` atomic persistence boundaries, and domain-to-HTTP error translation (`src/errors/map-domain-error.ts`). Inject repository/port interfaces into complex write use cases so they stay decoupled from Hono `Context` and Drizzle internals and remain unit-testable with in-memory fakes.
       - **CQRS-Lite Reads & Modular Organization**: Keep read-only catalog listings, search hydration, and analytics reports as direct Drizzle queries rather than hydrating Aggregates for reads. Split large services into `src/services/<domain>/` (e.g., `order/{checkout,payments,fulfillment,reports}.ts`, `product/{helpers,queries,products,variants,prices}.ts`) and DTO mappers into `src/services/mappers/<domain>.ts` with barrel `index.ts` files.
     - **Infrastructure & Delivery (`apps/<product>-api/src/`)**:
       - Implement Domain Repository Ports in `src/adapters/*-repository.ts` backed by Drizzle repositories in `src/repositories/`.
       - **Path-Mirrored Chained Hono Routes (`src/routes/`)**: Mirror the URL path hierarchy in directories (using `[param]` folders for dynamic path segments, e.g., `routes/admin/stores/[storeId]/promotions.ts`). Chain `.use()/.get()/.post()/.patch()/.delete()/.route()` calls directly and export `export type AppType = typeof app` from `src/index.ts`, read inherited path params via `requireParam(c, name)` (no `!` assertions), and instantiate services lazily via per-service helpers in `src/routes/services.ts`.
     - **Mandatory Unit Tests**:
       - **Domain Tests (`packages/<product>/tests/*.test.ts`)**: Use explicit `.ts` relative imports inside `packages/<product>/` (with `"allowImportingTsExtensions": true` in `tsconfig.json`) and verify via `node --test tests/**/*.test.ts` (zero DB/network or extra test-runner dependencies).
       - **Application Use-Case Tests (`apps/<product>-api/tests/*.test.ts`)**: Test multi-step write workflows (e.g., checkout, payment verification, SSO exchange, RBAC mutations) with in-memory repository fakes via `node --test tests/**/*.test.ts`.
6. **CI/CD (`.github/workflows/deploy.yml`)**:
   - When adding a new shared package or wiring an existing one into an app, update the `dorny/paths-filter` rules in `.github/workflows/deploy.yml` so changes to shared packages trigger dependent app deployments.
7. **Workspace Skills (`.agents/skills/`)**:
   - **`niwa-api-architecture`** (`.agents/skills/niwa-api-architecture/SKILL.md`) — Layered Hono + Drizzle + D1 backend architecture.
   - **`niwa-ui-design-system`** (`.agents/skills/niwa-ui-design-system/SKILL.md`) — `@niwa/ui` layers (`templates`, `components`, `patterns`, `primitives`, `tokens`), Tailwind CSS v4, brand themes, and `apps/labs` showcase conventions.
   - **`niwa-create-ui-component`** (`.agents/skills/niwa-create-ui-component/SKILL.md`) — Step-by-step workflow and templates for building new shared or app-local UI components using `@niwa/ui` tokens, semantic variants, Lucide icons, docs registration, and quality gates.
   - **`niwa-web-architecture`** (`.agents/skills/niwa-web-architecture/SKILL.md`) — Next.js 16 + OpenNext and Vite 8 + React Router v8 frontend wiring (`@niwa/auth`, `@niwa/api-client`, `@niwa/media`, Service Bindings).
   - **`niwa-new-product`** (`.agents/skills/niwa-new-product/SKILL.md`) — End-to-end checklist, port registry, and CI/CD templates for scaffolding new products.
   - **`niwa-create-ssr-app`** (`.agents/skills/niwa-create-ssr-app/SKILL.md`) — Step-by-step scaffolding for a new Next.js 16 + `@opennextjs/cloudflare` SSR web app.
   - **`niwa-create-spa-app`** (`.agents/skills/niwa-create-spa-app/SKILL.md`) — Step-by-step scaffolding for a new Vite 8 + React Router v8 Cloudflare Static Assets SPA.
   - **`niwa-cloudflare-deploy`** (`.agents/skills/niwa-cloudflare-deploy/SKILL.md`) — Cloudflare Workers, D1 migrations/batching, R2 edge caching, Service Bindings, and `.github/workflows/deploy.yml` CI/CD rules.
   - **`niwa-auth-security`** (`.agents/skills/niwa-auth-security/SKILL.md`) — `@niwa/auth` SSO, `auth-api` RBAC/ACL, HTTP security headers, safe R2 uploads, and monorepo security invariants.
   - **`niwa-labs-experiment`** (`.agents/skills/niwa-labs-experiment/SKILL.md`) — Local-first browser experiments (`@niwa/sqlite-wasm`, OPFS, COOP/COEP, lazy routes, 25 MiB asset limit) and `@niwa/ui` showcase updates in `apps/labs`.
   - **`niwa-readme-docs`** (`.agents/skills/niwa-readme-docs/SKILL.md`) — Workflow and drift-detection checklist for keeping root `README.md` and per-app READMEs synchronized with the monorepo.
