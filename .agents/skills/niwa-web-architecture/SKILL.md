---
name: niwa-web-architecture
description: >-
  Canonical frontend architecture for all Niwa web apps across both archetypes:
  Archetype A (Next.js 16 App Router + @opennextjs/cloudflare: web, pustaka-web,
  open-po-webapp, blog-web, toko-web) and Archetype B (Vite 8 + React Router v8
  SPAs on Cloudflare Static Assets: auth-web, labs). Use this skill whenever
  creating, refactoring, or debugging frontend pages, providers, SSO auth,
  API clients, SSR Cloudflare Service Bindings, media uploads, or OpenNext/Vite
  configs in any Niwa web app.
---

# Niwa Web Architecture (Next.js 16 + OpenNext & Vite 8 SPAs)

This skill is the frontend counterpart to `niwa-api-architecture`. It codifies the two frontend archetypes and the shared client/auth/media wiring used across `apps/*-web`, `apps/web`, `apps/open-po-webapp`, and `apps/labs`.

## 1. Fast Context Lookup Map (Minimize Round-Trips)

| What you need | Archetype A (Next.js 16 + OpenNext) | Archetype B (Vite 8 + React Router v8) |
| :--- | :--- | :--- |
| Framework & build config | `apps/<app>/next.config.ts`, `open-next.config.ts` | `apps/<app>/vite.config.ts` |
| Cloudflare Worker / Static Assets config | `apps/<app>/wrangler.jsonc` (`.open-next/worker.js` + Service Bindings) | `apps/<app>/wrangler.jsonc` (`assets.directory: "dist"`, `not_found_handling: "single-page-application"`) |
| Root layout, fonts, `data-brand`, color-scheme script | `apps/<app>/src/app/layout.tsx` | `apps/<app>/index.html`, `src/main.tsx` |
| Tailwind v4 + `@niwa/ui` tokens | `apps/<app>/src/app/globals.css` | `apps/<app>/src/index.css` |
| Universal Niwa favicons | `apps/<app>/src/app/{favicon.ico,icon.png,apple-icon.png}` | `apps/<app>/public/{favicon.ico,favicon.png,apple-touch-icon.png}` |
| SSO client (`@niwa/auth/client`) | `apps/<app>/src/lib/sso.ts` | `apps/<app>/src/lib/` |
| Browser API client (`@niwa/api-client`) & media uploads | `apps/<app>/src/lib/api.ts` | `apps/<app>/src/lib/` |
| SSR API client (Cloudflare Service Binding + HTTP fallback) | `apps/<app>/src/lib/server-api.ts` | N/A (client-only SPA) |
| Providers (`QueryProvider`, `AuthProvider`, `<Toaster />`) | `apps/<app>/src/providers/` | `apps/<app>/src/context/` |
| Shared packages | `packages/auth`, `packages/api-client`, `packages/media`, `packages/ui`, `packages/validators/*` | Same |

## 2. Two Frontend Archetypes

### Archetype A — Next.js 16 App Router + `@opennextjs/cloudflare`
Used for SEO/SSR product web apps: `web` (3000), `pustaka-web` (3001), `open-po-webapp` (3002), `blog-web` (3004), `toko-web` (3005).

```text
apps/<product>-web/
├── AGENTS.md                 # Must preserve <!-- BEGIN:nextjs-agent-rules -->
├── next.config.ts            # transpilePackages + initOpenNextCloudflareForDev()
├── open-next.config.ts       # defineCloudflareConfig()
├── postcss.config.mjs        # @tailwindcss/postcss
├── wrangler.jsonc            # .open-next/worker.js, nodejs_compat, Service Bindings, NEXT_PUBLIC_* vars
└── src/
    ├── app/
    │   ├── favicon.ico / icon.png / apple-icon.png
    │   ├── globals.css       # @import "tailwindcss"; @import "@niwa/ui/styles/tokens.css";
    │   ├── layout.tsx        # Playfair_Display + Open_Sans, data-brand, COLOR_SCHEME_INIT_SCRIPT, Providers
    │   └── <routes>/
    ├── components/           # App-specific components ONLY (never duplicate @niwa/ui primitives)
    ├── lib/
    │   ├── sso.ts            # createNiwaSsoClient({ appId, authApiUrl, authWebUrl })
    │   ├── api.ts            # createApiClient(...) + @niwa/media compressImage upload helpers
    │   └── server-api.ts     # getCloudflareContext({ async: true }) Service Binding → HTTP fallback
    └── providers/
        ├── query-provider.tsx
        └── auth-provider.tsx # useNiwaSsoSession + setOnUnauthorizedHandler
```

### Archetype B — Vite 8 + React Router v8 SPA (Cloudflare Static Assets)
Used for lightweight client-only portals and interactive demos: `auth-web` (3003), `labs` (5173).

```text
apps/<app>/
├── index.html                # Google Fonts, data-brand, color-scheme init script, favicons
├── vite.config.ts            # @vitejs/plugin-react + @tailwindcss/vite
├── wrangler.jsonc            # assets: { directory: "dist", not_found_handling: "single-page-application" }
└── src/
    ├── index.css             # @import "tailwindcss"; @import "@niwa/ui/styles/tokens.css";
    ├── main.tsx              # React Router v8 entrypoint
    ├── routes/
    ├── components/
    └── lib/
```

## 3. Non-Negotiable Frontend Rules

1. **Always transpile workspace packages in Next.js**:
   - List every consumed `@niwa/*` package (`@niwa/ui`, `@niwa/auth`, `@niwa/api-client`, `@niwa/media`, `@niwa/<product>-validators`) in `next.config.ts` `transpilePackages` and call `initOpenNextCloudflareForDev()`.
2. **Use Cloudflare Service Bindings for SSR API calls**:
   - In Archetype A `src/lib/server-api.ts`, try `getCloudflareContext({ async: true })` and call `env.<PRODUCT>_API.fetch("https://<product>-api.internal" + path)` first, falling back to `NEXT_PUBLIC_API_URL` for `next dev` / static build. Never rely on public loopback fetches inside production Cloudflare Workers.
3. **Standard SSO & API client wiring**:
   - Instantiate SSO via `createNiwaSsoClient(...)` from `@niwa/auth/client` and manage session state via `useNiwaSsoSession(...)` from `@niwa/auth/react`.
   - Instantiate HTTP calls via `createApiClient(...)` from `@niwa/api-client` wired to `getAccessToken` and `refreshAccessToken` for automatic 401 refresh-retry, and bind `setOnUnauthorizedHandler` to `sso.clearLocalSession()`.
4. **Compress images client-side before R2 upload**:
   - Wrap image uploads with `compressImage(file, { maxWidth, maxHeight, initialQuality: 0.82 })` from `@niwa/media` (with graceful fallback to the original `File` on error) so R2 stores lean WebP assets.
5. **Forms & validation**:
   - Reuse Zod v4 schemas from `@niwa/<product>-validators` with `react-hook-form` + `@hookform/resolvers` and `@niwa/ui/primitives` `Form*` components.
6. **Next.js 16 & UI consistency**:
   - Check `apps/<app>/node_modules/next/dist/docs/` before using or modifying Next.js 16 APIs (e.g., async `params`/`searchParams`, caching, middleware/proxy).
   - Pair with the `niwa-ui-design-system` skill for `@niwa/ui/templates`, `data-brand`, `COLOR_SCHEME_INIT_SCRIPT`, and universal favicons.

> Read [references/patterns.md](./references/patterns.md) for copy-pasteable templates of `next.config.ts`, `wrangler.jsonc`, `layout.tsx`, `sso.ts`, `api.ts`, `server-api.ts`, and `auth-provider.tsx`.

## 4. Verification Checklist

Before finishing any frontend task:
1. Run `pnpm --filter @niwa/<app> typecheck`.
2. Run `pnpm --filter @niwa/<app> lint` (where configured) and `pnpm --filter @niwa/<app> build`.
3. Verify `transpilePackages` in `next.config.ts` and `dorny/paths-filter` in `.github/workflows/deploy.yml` include any newly added `@niwa/*` workspace dependency.
4. Confirm zero Node-only APIs incompatible with Cloudflare Workers (`nodejs_compat`) and zero duplicated `components/ui/*` files.
