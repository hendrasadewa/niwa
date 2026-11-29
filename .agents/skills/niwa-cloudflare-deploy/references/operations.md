# Cloudflare & CI/CD Operations Reference

Quick-reference CLI commands, R2 caching patterns, and CI dependency rules for `niwa`.

---

## 1. Provisioning New Cloudflare Resources

```bash
# 1. Create a D1 database (copy returned database_id into apps/<product>-api/wrangler.jsonc)
pnpm --filter @niwa/<product>-api exec wrangler d1 create <product>-db

# 2. Create an R2 bucket (add bucket_name to apps/<product>-api/wrangler.jsonc)
pnpm --filter @niwa/<product>-api exec wrangler r2 bucket create <product>-media

# 3. Generate & apply Drizzle migrations locally and remotely
pnpm --filter @niwa/<product>-api db:generate
pnpm --filter @niwa/<product>-api db:migrate:local
pnpm --filter @niwa/<product>-api db:migrate:remote

# 4. Set Worker runtime secrets (never commit secrets in wrangler.jsonc)
pnpm --filter @niwa/<product>-api exec wrangler secret put <SECRET_NAME>
```

---

## 2. R2 Caching & Edge Cache Pattern (from `apps/pustaka-api`)

```ts
const PUBLIC_IMMUTABLE_CACHE_CONTROL = "public, max-age=31536000, immutable";
const PUBLIC_REVALIDATE_CACHE_CONTROL =
  "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400";
const PRIVATE_NO_STORE_CACHE_CONTROL = "private, no-store";

function getEdgeCache(): Cache | null {
  if (typeof caches === "undefined") return null;
  return (caches as unknown as { default?: Cache }).default ?? null;
}

function scheduleBackground(c: Context<AppEnv>, promise: Promise<unknown>) {
  try {
    c.executionCtx.waitUntil(promise);
  } catch {
    // Ignore outside Cloudflare Worker runtime (e.g., unit tests)
  }
}
```

Mandatory R2 response headers:
```ts
const headers = new Headers();
headers.set("Content-Type", object.httpMetadata?.contentType ?? "image/webp");
headers.set("X-Content-Type-Options", "nosniff");
headers.set("Cache-Control", isPublic ? PUBLIC_IMMUTABLE_CACHE_CONTROL : PRIVATE_NO_STORE_CACHE_CONTROL);
if (object.httpEtag) {
  headers.set("ETag", object.httpEtag);
}
```

---

## 3. `.github/workflows/deploy.yml` Package Dependency Matrix

Whenever an app imports a workspace package, its `dorny/paths-filter` entry must include that package's glob:

| App type | Required `packages/*` filters |
| :--- | :--- |
| `apps/auth-api` | `packages/api-core/**`, `packages/validators/auth/**` |
| `apps/<product>-api` | `packages/api-core/**`, `packages/auth/**`, `packages/validators/<product>/**` |
| `apps/<product>-web` (Next.js) | `packages/api-client/**`, `packages/auth/**`, `packages/ui/**`, `packages/validators/<product>/**` (+ `packages/media/**` if uploading images) |
| `apps/auth-web` (Vite SPA) | `packages/ui/**`, `packages/validators/auth/**` |
| `apps/labs` (Vite SPA) | `packages/ui/**`, `packages/sqlite-wasm/**` |
| `apps/web` (Next.js) | `packages/ui/**` |

Always check that every deploy job includes:
```yaml
    env:
      CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
      CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
```
