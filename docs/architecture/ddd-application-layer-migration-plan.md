# Plan: Migrate DDD Application Layer from `packages/*` into `apps/*-api` (Option 1 — Pragmatic DDD)

> **Handover Instructions for Antigravity Agent**
>
> This document is a self-contained execution plan for refactoring the Niwa monorepo from a split "double application layer" (`packages/<product>/application/` + `apps/<product>-api/src/services/`) to **Option 1 (Pragmatic DDD)**:
> - `packages/<product>` = **Pure Domain Layer only** (`domain/`, `tests/`).
> - `apps/<product>-api/src/services/` = **Single Application Layer** (write use cases, authorization/tenant checks, D1 `db.batch([...])` boundaries, CQRS-Lite reads, DTO mapping), with application use-case unit tests in `apps/<product>-api/tests/`.
>
> `AGENTS.md` has already been updated to reflect this target architecture. Execute the phases below in order, verifying tests and typechecks after every phase.

---

## 1. Goals & Non-Negotiable Invariants

### Goals
1. Remove the `application/` directory and `./application` export from all four DDD packages:
   - `packages/blog` → `apps/blog-api`
   - `packages/pustaka` → `apps/pustaka-api`
   - `packages/oauth` → `apps/auth-api`
   - `packages/toko` → `apps/toko-api`
2. Consolidate write use-case orchestration into each API app's `src/services/` layer so there is **only one Application Layer** per product.
3. Preserve **100% of existing domain and use-case unit test coverage**:
   - Pure domain tests stay in `packages/<product>/tests/*.test.ts`.
   - Application use-case tests move to `apps/<product>-api/tests/*.test.ts` and run via native `node --test tests/**/*.test.ts` with in-memory fakes (zero DB/network).
4. Simplify awkward cross-package transaction workarounds (e.g., `createCheckoutStagingRepos` in `apps/toko-api`) where the application layer can now coordinate D1 `db.batch([...])` directly.

### Non-Negotiable Invariants
- **Zero HTTP / DTO breaking changes**: All route paths, request/response JSON shapes, HTTP status codes, and error codes must remain identical.
- **Zero D1 schema changes**: Do not modify `src/db/schema.ts` or generate new SQL migrations.
- **Strict domain purity**: `packages/<product>/domain/` must remain 100% free of Hono, Drizzle, Zod, and Cloudflare imports.
- **Strict one-way dependencies in `apps/*-api`**: `routes` → `services` → `repositories` / `adapters` → `db`. Keep write use cases inside `src/services/` decoupled from Hono `Context` so they stay unit-testable.
- **Native Node test runner compatibility**: Every `apps/*-api` package running `node --test tests/**/*.test.ts` must work cleanly under Node's TypeScript type-stripping (check `"type": "module"` or `.ts` extension imports in `src/services/` / `tests/` as needed, without breaking Wrangler bundling or `tsc --noEmit`).

---

## 2. Target Structure per Product

### `packages/<product>/` (Pure Domain Model)
```text
packages/<product>/
├── domain/
│   ├── shared/
│   └── <context>/
│       ├── entities/
│       ├── value-objects/
│       ├── repositories/     # Repository port interfaces speaking in Domain Entities
│       ├── errors.ts
│       └── index.ts
├── tests/                    # Pure domain invariant & aggregate unit tests only
│   └── *.test.ts
├── index.ts                  # Re-exports domain/* only (no application/)
├── package.json              # Exports "./domain/*" only (remove "./application")
└── tsconfig.json
```

### `apps/<product>-api/` (Single Application Layer + Infra + Delivery)
```text
apps/<product>-api/
├── src/
│   ├── adapters/             # Drizzle / WebCrypto / WebAuthn implementations of domain ports
│   ├── db/
│   ├── errors/               # AppError catalog + map-domain-error.ts
│   ├── middlewares/
│   ├── repositories/         # Drizzle query/persistence repos
│   ├── routes/               # Thin path-mirrored Hono routes (unchanged HTTP surface)
│   ├── services/             # Single Application Layer:
│   │   ├── <domain>/         #   - Write use cases (injectable ports) + CQRS-Lite reads
│   │   ├── mappers/          #   - Domain/Row → DTO mappers
│   │   └── errors.ts         #   - ApplicationError (if still needed) or direct AppError
│   ├── types/
│   ├── utils/
│   └── validators/
├── tests/                    # Application use-case unit tests (in-memory fakes, zero DB)
│   └── *.test.ts
├── package.json              # Add "test": "node --test tests/**/*.test.ts"
└── tsconfig.json             # Ensure "include": ["src"] (or include tests if typechecked)
```

> **Note on `ApplicationError`:**
> Previously, `packages/{oauth,toko}/application/errors.ts` defined `ApplicationError` because packages could not import `AppError` from `@niwa/api-core`. Now that use cases live inside `apps/*-api`, you may either:
> - **Option A (lowest risk during migration):** Move `ApplicationError` into `apps/<product>-api/src/errors/application-error.ts` and keep `map*DomainError` translating it, so existing error mappings and use-case tests require minimal changes; OR
> - **Option B (cleanest long-term):** Throw typed `AppError` (via `<Product>Errors.*`) directly from `apps/<product>-api/src/services/` and update `map*DomainError` to only translate `*DomainError` classes.
>
> Prefer **Option A** for complex domains (`oauth`, `toko`) to keep diffs tight and verifiable, or **Option B** where trivial (`blog`, `pustaka`).

---

## 3. Phased Execution Plan

Execute one product at a time, smallest to largest, running verification gates after each phase.

### Phase 1 — Pilot: `blog` (`packages/blog` → `apps/blog-api`)
**Scope:**
- Source: `packages/blog/application/` (`drafts/index.ts`, `index.ts`)
- Target: `apps/blog-api/src/services/drafts.ts` (and `apps/blog-api/tests/`)
- Tests to split/move: `packages/blog/tests/blog.test.ts`

**Steps:**
1. Inspect `packages/blog/application/drafts/index.ts`, `apps/blog-api/src/services/drafts.ts`, and `packages/blog/tests/blog.test.ts`.
2. Inline/move the draft write use-case logic into `apps/blog-api/src/services/drafts.ts` (keeping injectable port functions exported so unit tests can call them with in-memory fakes).
3. Split `packages/blog/tests/blog.test.ts`:
   - Keep pure domain entity/invariant tests in `packages/blog/tests/blog.test.ts`.
   - Move application use-case tests to `apps/blog-api/tests/drafts.test.ts`.
4. Add `"test": "node --test tests/**/*.test.ts"` to `apps/blog-api/package.json` and verify Node test execution + Wrangler compatibility (confirm whether `apps/blog-api/package.json` needs `"type": "module"` or how Node resolves `.ts` imports).
5. Remove `packages/blog/application/`, remove `"./application"` from `packages/blog/package.json`, and remove `application` re-exports from `packages/blog/index.ts`.
6. Update `apps/blog-api/src/errors/map-domain-error.ts` (if it imports from `@niwa/blog/application`).

**Phase 1 Verification:**
```bash
pnpm --filter @niwa/blog test
pnpm --filter @niwa/blog typecheck
pnpm --filter @niwa/blog-api test
pnpm --filter @niwa/blog-api typecheck
```

---

### Phase 2 — `pustaka` (`packages/pustaka` → `apps/pustaka-api`)
**Scope:**
- Source: `packages/pustaka/application/` (`catalog/`, `reading/`, `libraries/` — 11 files in `libraries/`: `access.ts`, `create-invite.ts`, `create-library.ts`, `delete-library.ts`, `join-by-invite.ts`, `leave-library.ts`, `remove-member.ts`, `revoke-invite.ts`, `transfer-ownership.ts`, `update-library.ts`, `index.ts`)
- Target: `apps/pustaka-api/src/services/` (`libraries.ts`, `library-access.ts`, `library-invites.ts`, `books.ts`, `bookshelves.ts`, `reading-list.ts`, `reading-progress.ts`, `reviews.ts`)
- Tests to split/move: `packages/pustaka/tests/pustaka.test.ts`

**Steps:**
1. Audit all imports of `@niwa/pustaka/application` in `apps/pustaka-api/src/`.
2. Move write use-case functions into `apps/pustaka-api/src/services/` (e.g., `src/services/libraries/` or co-located in the existing service files) and eliminate double-wrapper pass-throughs.
3. Split `packages/pustaka/tests/pustaka.test.ts` into:
   - Pure domain tests in `packages/pustaka/tests/`.
   - Application use-case tests in `apps/pustaka-api/tests/`.
4. Add `"test": "node --test tests/**/*.test.ts"` to `apps/pustaka-api/package.json`.
5. Remove `packages/pustaka/application/`, `"./application"` from `packages/pustaka/package.json`, and `application` re-exports from `packages/pustaka/index.ts`.
6. Clean up `apps/pustaka-api/src/errors/map-domain-error.ts`.

**Phase 2 Verification:**
```bash
pnpm --filter @niwa/pustaka test
pnpm --filter @niwa/pustaka typecheck
pnpm --filter @niwa/pustaka-api test
pnpm --filter @niwa/pustaka-api typecheck
```

---

### Phase 3 — `oauth` (`packages/oauth` → `apps/auth-api`)
**Scope:**
- Source: `packages/oauth/application/` (35+ use-case files across `identity/`, `passkeys/`, `rbac/`, `sessions/`, `sso/`, plus `errors.ts`)
- Target: `apps/auth-api/src/services/` (`account.ts`, `apps.ts`, `auth.ts`, `email-verification.ts`, `passkeys.ts`, `permissions.ts`, `profile.ts`, `roles.ts`, `sso.ts`, `users.ts`)
- Tests to split/move:
  - `packages/oauth/tests/shared.test.ts` (stays in `packages/oauth/tests/`)
  - `packages/oauth/tests/identity-and-sessions.test.ts` (split domain vs use-case)
  - `packages/oauth/tests/rbac.test.ts` (split domain vs use-case)
  - `packages/oauth/tests/sso-and-passkeys.test.ts` (split domain vs use-case)

**Steps:**
1. Move `packages/oauth/application/errors.ts` (`ApplicationError`) into `apps/auth-api/src/errors/application-error.ts` and update `apps/auth-api/src/errors/map-domain-error.ts`.
2. Migrate each bounded context's use cases one by one into `apps/auth-api/src/services/`:
   - `rbac/` (`apps.ts`, `roles.ts`, `permissions.ts`, `users.ts`)
   - `identity/` (`auth.ts`, `account.ts`, `profile.ts`, `email-verification.ts`, `users.ts`)
   - `sessions/` (`auth.ts`, `account.ts`)
   - `sso/` (`sso.ts`)
   - `passkeys/` (`passkeys.ts`)
   - Collapse redundant thin wrappers where `services/*.ts` was only calling `execute*()` and immediately returning. Keep injectable use-case functions exported (or in `src/services/<context>/`) so unit tests remain clean and DB-free.
3. Move application use-case tests to `apps/auth-api/tests/` and keep pure domain tests in `packages/oauth/tests/`.
4. Add `"test": "node --test tests/**/*.test.ts"` to `apps/auth-api/package.json`.
5. Remove `packages/oauth/application/`, `"./application"` from `packages/oauth/package.json`, and `application` re-exports from `packages/oauth/index.ts`.

**Phase 3 Verification:**
```bash
pnpm --filter @niwa/oauth test
pnpm --filter @niwa/oauth typecheck
pnpm --filter @niwa/auth-api test
pnpm --filter @niwa/auth-api typecheck
```

---

### Phase 4 — `toko` (`packages/toko` → `apps/toko-api`)
**Scope:**
- Source: `packages/toko/application/` (23+ files across `cart/`, `orders/`, `preorder-batches/`, `products/`, `promotions/`, `shipping/`, plus `errors.ts`)
- Target: `apps/toko-api/src/services/` (`order/{checkout,fulfillment,payments,reports}.ts`, `product/{products,variants,prices,queries,helpers}.ts`, `preorder-batch.ts`, `promotion.ts`, `shipment.ts`, `store.ts`)
- Tests to move/keep:
  - Keep in `packages/toko/tests/` (pure domain): `orders.test.ts`, `preorder-batches.test.ts`, `products-and-cart.test.ts`, `promotions.test.ts`, `shipping.test.ts` (verify none import from `../application/`).
  - Move to `apps/toko-api/tests/` (application use cases): `checkout-use-cases.test.ts`, `order-use-cases.test.ts`, `pos-use-cases.test.ts`, `preorder-batch-use-cases.test.ts`, `product-use-cases.test.ts` (plus any use-case tests inside the other files).

**Steps:**
1. Move `packages/toko/application/errors.ts` (`ApplicationError`) into `apps/toko-api/src/errors/application-error.ts` and update `apps/toko-api/src/errors/map-domain-error.ts`.
2. Migrate each context into `apps/toko-api/src/services/`:
   - `shipping/` → `src/services/shipment.ts`
   - `promotions/` → `src/services/promotion.ts`
   - `preorder-batches/` → `src/services/preorder-batch.ts`
   - `products/` → `src/services/product/{products,variants,prices}.ts`
   - `cart/` → check if unused or consumed by `toko-api`; if pure cart validation helper, evaluate whether it belongs in `packages/toko/domain/cart` or `apps/toko-api/src/services/`.
   - `orders/` → `src/services/order/{checkout,payments,fulfillment}.ts`
3. **Simplify D1 atomic checkout persistence**:
   - Inspect `apps/toko-api/src/adapters/checkout-staging.ts` and `apps/toko-api/src/services/order/checkout.ts`.
   - Since checkout orchestration now lives in `apps/toko-api`, review whether the staging adapter can be simplified or directly coordinated with `orderRepo.createOrderAtomic(...)` without losing unit testability of the checkout logic.
4. Move all `*-use-cases.test.ts` files into `apps/toko-api/tests/` and update their imports.
5. Add `"test": "node --test tests/**/*.test.ts"` to `apps/toko-api/package.json`.
6. Remove `packages/toko/application/`, `"./application"` from `packages/toko/package.json`, and `application` re-exports from `packages/toko/index.ts`.

**Phase 4 Verification:**
```bash
pnpm --filter @niwa/toko test
pnpm --filter @niwa/toko typecheck
pnpm --filter @niwa/toko-api test
pnpm --filter @niwa/toko-api typecheck
```

---

### Phase 5 — Documentation, Skills & Full Monorepo Verification

1. **Sync `README.md`**: Update the `packages/{blog,oauth,pustaka,toko}` rows in root `README.md` (currently mentioning `domain/* + application/*`) to describe them as pure DDD domain models (`domain/*`), and note `pnpm test` for `apps/*-api`.
2. **Audit `.agents/skills/`**: Grep `.agents/skills/` for any stale references to `packages/<product>/application/` and update them to match `AGENTS.md`.
3. **Audit residual imports**:
   ```bash
   grep -rn "@niwa/\(toko\|oauth\|pustaka\|blog\)/application" apps/ packages/
   ```
   Must return zero matches.
4. **Run full workspace checks**:
   ```bash
   pnpm --filter @niwa/blog test
   pnpm --filter @niwa/blog-api test
   pnpm --filter @niwa/pustaka test
   pnpm --filter @niwa/pustaka-api test
   pnpm --filter @niwa/oauth test
   pnpm --filter @niwa/auth-api test
   pnpm --filter @niwa/toko test
   pnpm --filter @niwa/toko-api test
   pnpm typecheck
   ```
5. **Sanity-check Wrangler dry-run bundling** (optional but recommended for at least one API, e.g., `toko-api` and `auth-api`) to confirm Cloudflare Workers bundling succeeds with any `"type": "module"` or import-extension adjustments:
   ```bash
   pnpm --filter @niwa/toko-api exec wrangler deploy --dry-run
   pnpm --filter @niwa/auth-api exec wrangler deploy --dry-run
   ```

---

## 4. Definition of Done

- [ ] No `packages/*/application/` directories or `"./application"` package exports remain.
- [ ] Each `packages/{blog,oauth,pustaka,toko}` contains only pure `domain/` code and domain unit tests, with zero Hono/Drizzle/Zod/Cloudflare imports.
- [ ] Each `apps/{blog,pustaka,auth,toko}-api` owns a single Application Layer in `src/services/` with zero redundant pass-through wrappers around package use cases.
- [ ] All domain tests (`packages/*/tests/`) and application use-case tests (`apps/*-api/tests/`) pass via `node --test`.
- [ ] `pnpm typecheck` passes across the entire monorepo.
- [ ] `AGENTS.md` and `README.md` are fully aligned with Option 1.
