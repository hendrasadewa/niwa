---
name: niwa-create-ssr-app
description: >-
  Step-by-step scaffolding guide for creating a new SSR web app in the Niwa
  monorepo (Archetype A: Next.js 16 App Router + @opennextjs/cloudflare +
  Tailwind CSS v4 + @niwa/ui + Cloudflare Service Bindings + security headers).
  Use this skill whenever creating a new SEO/SSR frontend app (apps/<name>-web
  or standalone Next.js app) in niwa.
---

# Create a Niwa SSR App (Next.js 16 + `@opennextjs/cloudflare`)

Use this skill whenever scaffolding a new **Archetype A (SSR)** web app in `apps/<app>` (e.g., `apps/<product>-web`). For client-only SPAs, use `niwa-create-spa-app` instead.

## 1. Prerequisites & Naming

- **Directory**: `apps/<product>-web` (or `apps/<name>` for standalone sites)
- **Package name**: `@niwa/<product>-web`
- **Cloudflare Worker**: `niwa-<product>-web`
- **Custom domain**: `<product>.hendrasadewa.com`
- **Dev port**: Pick the next free port from `niwa-new-product` (`3006+`; currently taken: `3000` web, `3001` pustaka-web, `3002` open-po-webapp, `3003` auth-web, `3004` blog-web, `3005` toko-web).

## 2. Target Directory Skeleton

```text
apps/<product>-web/
├── AGENTS.md                 # Include Next.js 16 agent rules block
├── eslint.config.mjs         # eslint-config-next/core-web-vitals + typescript
├── next.config.ts            # transpilePackages + security headers() + initOpenNextCloudflareForDev()
├── open-next.config.ts       # defineCloudflareConfig()
├── package.json              # "catalog:" deps + dev/build/typecheck/lint/preview/deploy scripts
├── postcss.config.mjs        # @tailwindcss/postcss
├── tsconfig.json             # @/* → ./src/*
├── wrangler.jsonc            # .open-next/worker.js, nodejs_compat, Service Binding, NEXT_PUBLIC_* vars
└── src/
    ├── app/
    │   ├── favicon.ico       # Copy from packages/ui/src/assets/favicon.ico
    │   ├── icon.png          # Copy from packages/ui/src/assets/favicon.png
    │   ├── apple-icon.png    # Copy from packages/ui/src/assets/apple-touch-icon.png
    │   ├── globals.css       # @import "tailwindcss"; @import "@niwa/ui/styles/tokens.css";
    │   ├── layout.tsx        # Playfair_Display + Open_Sans, data-brand, COLOR_SCHEME_INIT_SCRIPT, Providers
    │   └── page.tsx          # Built with @niwa/ui/templates (AppShell / HeroSection / etc.)
    ├── components/           # App-specific components ONLY (zero duplicated @niwa/ui primitives)
    ├── lib/
    │   ├── sso.ts            # createNiwaSsoClient (if authenticated)
    │   ├── api.ts            # createApiClient + optional @niwa/media compressImage
    │   └── server-api.ts     # getCloudflareContext({ async: true }) Service Binding → HTTP fallback
    └── providers/
        ├── query-provider.tsx
        └── auth-provider.tsx # useNiwaSsoSession (if authenticated)
```

## 3. Step-by-Step Creation Workflow

Read [references/templates.md](./references/templates.md) for starter config files, and `niwa-web-architecture/references/patterns.md` for `layout.tsx`, `sso.ts`, `api.ts`, and `server-api.ts`.

1. **Scaffold root config files**:
   - Create `package.json` using `"catalog:"` for shared packages and `"workspace:*"` for `@niwa/*` packages (never create a nested `pnpm-lock.yaml`).
   - Create `tsconfig.json`, `postcss.config.mjs`, `eslint.config.mjs`, `open-next.config.ts`, `next.config.ts`, and `wrangler.jsonc`.
   - Ensure `next.config.ts` lists every consumed `@niwa/*` package in `transpilePackages`, defines HTTP `securityHeaders` via `async headers()`, and calls `initOpenNextCloudflareForDev()`.
2. **Copy universal Niwa favicons**:
   - Copy `packages/ui/src/assets/{favicon.ico,favicon.png,apple-touch-icon.png}` to `src/app/{favicon.ico,icon.png,apple-icon.png}`.
3. **Create App Router shell & providers**:
   - Create `src/app/globals.css` with Tailwind CSS v4 + `@niwa/ui/styles/tokens.css`.
   - Create `src/app/layout.tsx` with `Playfair_Display`, `Open_Sans`, `data-brand`, `COLOR_SCHEME_INIT_SCRIPT`, `QueryProvider`, `AuthProvider` (if authenticated), and `<Toaster />`.
   - Create `src/providers/query-provider.tsx` and (if using SSO/API) `src/lib/{sso,api,server-api}.ts` + `src/providers/auth-provider.tsx`.
4. **Add `AGENTS.md`**:
   - Create `apps/<product>-web/AGENTS.md` with the Next.js 16 `<!-- BEGIN:nextjs-agent-rules -->` block pointing to `node_modules/next/dist/docs/`.
5. **Wire monorepo & CI**:
   - Add `dev:<product>-web` and `deploy:<product>-web` to root `package.json`.
   - Add `<product>-web` to `.github/workflows/deploy.yml` (`workflow_dispatch`, `changes.outputs`, `dorny/paths-filter` including every consumed `packages/*`, and `deploy-<product>-web` job with `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, and `NEXT_PUBLIC_*` env vars).
   - Register the app in root `AGENTS.md`.

## 4. Verification Checklist

1. Run `pnpm install` at repo root.
2. Run `pnpm --filter @niwa/<product>-web typecheck`.
3. Run `pnpm --filter @niwa/<product>-web lint`.
4. Run `pnpm --filter @niwa/<product>-web build`.
5. Confirm `next.config.ts` includes `securityHeaders` and `transpilePackages`, and `wrangler.jsonc` matches the API Service Binding name.
