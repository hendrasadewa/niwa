---
name: niwa-cloudflare-deploy
description: >-
  Cloudflare Workers, D1 database migrations and batching, R2 storage and edge
  caching, Service Bindings, OpenNext/Static Assets deployment, and GitHub
  Actions CI/CD (.github/workflows/deploy.yml) rules for the Niwa monorepo.
  Use this skill whenever configuring wrangler.jsonc, provisioning D1/R2,
  writing R2 media routes, debugging Cloudflare Workers runtime issues, or
  updating CI/CD deployment pipelines.
---

# Niwa Cloudflare & CI/CD Operations

All Niwa products deploy exclusively to **Cloudflare Workers**, **Cloudflare D1**, **Cloudflare R2**, and **Cloudflare Static Assets** via Wrangler, `@opennextjs/cloudflare`, and GitHub Actions.

## 1. Fast Context Lookup Map (Minimize Round-Trips)

| What you need | Exact path |
| :--- | :--- |
| Main CI/CD deployment pipeline & `paths-filter` | `.github/workflows/deploy.yml` |
| Manual R2 WebP batch compression workflow | `.github/workflows/compress-pustaka-covers.yml` |
| API Worker config (D1, R2, Service Bindings, CORS) | `apps/<product>-api/wrangler.jsonc` |
| SSR Web Worker config (OpenNext + Service Bindings) | `apps/<product>-web/wrangler.jsonc`, `open-next.config.ts` |
| SPA Static Assets config | `apps/<app>/wrangler.jsonc` (`assets.not_found_handling`) |
| Drizzle D1 schema & generated SQL migrations | `apps/<product>-api/src/db/schema.ts`, `apps/<product>-api/drizzle/` |
| Reference R2 caching + ETag + edge cache route | `apps/pustaka-api/src/routes/books/covers.ts` |
| Client-side WebP compression before R2 upload | `packages/media/src/compress-image.ts` (`@niwa/media`) |

## 2. `wrangler.jsonc` & Workers Runtime Rules

1. **Always use `wrangler.jsonc`** (never `wrangler.toml`), with `"$schema": "node_modules/wrangler/config-schema.json"` and `"compatibility_flags": ["nodejs_compat"]` for APIs and Next.js SSR apps.
2. **Custom domains**: Bind production domains via `"routes": [{ "pattern": "<subdomain>.hendrasadewa.com", "custom_domain": true }]`.
3. **Service Bindings over public loopback**:
   - Resource APIs bind `AUTH_API` → `niwa-auth-api` so JWKS verification stays on Cloudflare's internal network.
   - SSR web apps bind `<PRODUCT>_API` → `niwa-<product>-api` and use `getCloudflareContext({ async: true })` in `src/lib/server-api.ts` (falling back to `NEXT_PUBLIC_API_URL` only in local dev).
4. **No module-scope bindings**: D1 (`c.env.DB`), R2 (`c.env.BUCKET`), and env vars only exist per request. Never cache Drizzle instances or env values globally across requests.

## 3. Cloudflare D1 Rules

1. **Schema-first migrations**:
   - Edit `src/db/schema.ts` → run `pnpm --filter @niwa/<api> db:generate` → test with `db:migrate:local` → deploy runs `db:migrate:remote`.
   - Never hand-edit generated files in `drizzle/`.
2. **Atomicity via `db.batch([...])`**:
   - D1 does **not** support interactive `db.transaction(...)`. Use `db.batch([...])` for atomic multi-statement writes (e.g., quota reservation + order creation).
3. **Production `database_id` check**:
   - Never merge a placeholder `database_id` to `main`. Provision with `wrangler d1 create <product>-db` first and paste the real UUID into `wrangler.jsonc`.

## 4. Cloudflare R2, Media & Edge Caching Rules

1. **Client-side WebP compression**: Compress user image uploads via `compressImage()` from `@niwa/media` before hitting API upload endpoints.
2. **Server-owned keys & validation**:
   - Always generate R2 object keys server-side with fixed prefixes (e.g., `covers/<id>`, `stores/<storeId>/<folder>/<uuid>.webp`). Never accept raw R2 keys from clients.
   - Validate image magic bytes on the server and always serve R2 objects with `X-Content-Type-Options: nosniff`.
3. **Cache-Control policy by sensitivity**:
   - **Public immutable/versioned media** (e.g., `?v=<hash>` covers, product photos): `public, max-age=31536000, immutable` + Cloudflare `caches.default` + `ETag` (`If-None-Match` → `304`).
   - **Public mutable media**: `public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400`.
   - **Private / sensitive uploads** (payment receipts, proofs): `private, no-store` (or `private, max-age=3600, must-revalidate` for authenticated user-only assets) and **never** put them in `caches.default`.
   - Use `c.executionCtx.waitUntil(...)` for background cache population/invalidation.

## 5. CI/CD (`.github/workflows/deploy.yml`) Rules

1. **Update `dorny/paths-filter` whenever wiring shared packages**:
   - Every app's filter must list its own `apps/<app>/**` PLUS every `packages/*` directory it imports (`api-core`, `auth`, `api-client`, `media`, `ui`, `sqlite-wasm`, `validators/<product>`).
2. **Deploy ordering & secrets**:
   - `deploy-auth-api` runs first → `deploy-<product>-api` (runs `typecheck` → `db:migrate:remote` → `deploy`) → `deploy-<product>-web` (runs `typecheck` → `deploy`).
   - Every deploy job **must** set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in `env:`.
   - Every web deploy job **must** pass its build-time public env vars (`NEXT_PUBLIC_*` for Next.js or `VITE_*` for Vite) in `env:`.

> Read [references/operations.md](./references/operations.md) for exact `wrangler` provisioning commands, R2 cache-header snippets, and the `deploy.yml` package dependency matrix.

## 6. Verification Checklist

Before deploying or modifying Cloudflare/CI config:
1. Run `pnpm --filter @niwa/<app> typecheck` and `pnpm --filter @niwa/<app> build`.
2. For D1 schema changes, verify `pnpm --filter @niwa/<api> db:migrate:local` succeeds cleanly.
3. Verify `wrangler.jsonc` has real `database_id` / `bucket_name`, strict `ALLOWED_ORIGINS`, and valid Service Binding names matching target Worker `name`s.
4. Verify `.github/workflows/deploy.yml` has matching `paths-filter` entries, `workflow_dispatch` option, `CLOUDFLARE_*` secrets, and public build env vars.
