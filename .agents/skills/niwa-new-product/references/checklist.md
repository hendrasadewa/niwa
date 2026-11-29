# Niwa New Product — Scaffolding Snippets

Copy-pasteable templates modeled on `toko-api`, `toko-web`, and `@niwa/toko-validators`.

---

## 1. `packages/validators/<product>/package.json`

```json
{
  "name": "@niwa/<product>-validators",
  "version": "0.0.0",
  "description": "Shared Zod v4 validation schemas and DTOs for <Product>",
  "license": "ISC",
  "author": "Hendra Sadewa <me@hendrasadewa.com>",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "exports": {
    ".": "./src/index.ts"
  },
  "packageManager": "pnpm@10.32.1",
  "scripts": {
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "zod": "catalog:"
  },
  "devDependencies": {
    "typescript": "catalog:"
  }
}
```

---

## 2. `apps/<product>-api/wrangler.jsonc`

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "niwa-<product>-api",
  "main": "src/index.ts",
  "compatibility_date": "2026-08-22",
  "compatibility_flags": ["nodejs_compat"],
  "routes": [
    {
      "pattern": "<product>.api.hendrasadewa.com",
      "custom_domain": true
    }
  ],
  "dev": {
    "port": 8793
  },
  "vars": {
    "AUTH_API_URL": "https://auth.api.hendrasadewa.com",
    "JWT_ISSUER": "https://auth.api.hendrasadewa.com",
    "ALLOWED_ORIGINS": "https://<product>.hendrasadewa.com"
  },
  "services": [
    {
      "binding": "AUTH_API",
      "service": "niwa-auth-api"
    }
  ],
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "<product>-db",
      "database_id": "<replace-with-wrangler-d1-id>",
      "migrations_dir": "drizzle"
    }
  ],
  "r2_buckets": [
    {
      "binding": "BUCKET",
      "bucket_name": "<product>-media"
    }
  ]
}
```

---

## 3. Root `package.json` Scripts

```json
{
  "dev:<product>": "pnpm --filter @niwa/<product>-api dev",
  "dev:<product>-web": "pnpm --filter @niwa/<product>-web dev",
  "deploy:<product>": "pnpm --filter @niwa/<product>-api run deploy",
  "deploy:<product>-web": "pnpm --filter @niwa/<product>-web run deploy"
}
```

---

## 4. `.github/workflows/deploy.yml` Additions

### A. `workflow_dispatch.inputs.app.options`
```yaml
          - <product>-api
          - <product>-web
```

### B. `jobs.changes.outputs`
```yaml
      <product>_api: ${{ (github.event_name == 'workflow_dispatch' && (inputs.app == 'all' || inputs.app == '<product>-api')) || steps.filter.outputs.<product>_api == 'true' }}
      <product>_web: ${{ (github.event_name == 'workflow_dispatch' && (inputs.app == 'all' || inputs.app == '<product>-web')) || steps.filter.outputs.<product>_web == 'true' }}
```

### C. `dorny/paths-filter` Filters
```yaml
            <product>_api:
              - 'apps/<product>-api/**'
              - 'packages/api-core/**'
              - 'packages/auth/**'
              - 'packages/validators/<product>/**'
            <product>_web:
              - 'apps/<product>-web/**'
              - 'packages/api-client/**'
              - 'packages/auth/**'
              - 'packages/media/**'
              - 'packages/ui/**'
              - 'packages/validators/<product>/**'
```

### D. Deploy Jobs
```yaml
  deploy-<product>-api:
    needs: [changes, deploy-auth-api]
    if: ${{ always() && needs.deploy-auth-api.result != 'failure' && needs.deploy-auth-api.result != 'cancelled' && needs.changes.outputs.<product>_api == 'true' }}
    runs-on: ubuntu-latest
    env:
      CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
      CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm --filter @niwa/<product>-api typecheck
      - run: pnpm --filter @niwa/<product>-api db:migrate:remote
      - run: pnpm --filter @niwa/<product>-api run deploy

  deploy-<product>-web:
    needs: [changes, deploy-<product>-api]
    if: ${{ always() && needs.deploy-<product>-api.result != 'failure' && needs.deploy-<product>-api.result != 'cancelled' && needs.changes.outputs.<product>_web == 'true' }}
    runs-on: ubuntu-latest
    env:
      CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
      CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
      NEXT_PUBLIC_SITE_URL: https://<product>.hendrasadewa.com
      NEXT_PUBLIC_API_URL: https://<product>.api.hendrasadewa.com
      NEXT_PUBLIC_AUTH_API_URL: https://auth.api.hendrasadewa.com
      NEXT_PUBLIC_AUTH_WEB_URL: https://auth.hendrasadewa.com
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm --filter @niwa/<product>-web typecheck
      - run: pnpm --filter @niwa/<product>-web run deploy
```
