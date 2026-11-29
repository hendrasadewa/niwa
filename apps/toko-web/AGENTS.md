# AGENTS.md — `@niwa/toko-web`

Next.js 16 App Router + OpenNext (`@opennextjs/cloudflare`) frontend for **Toko** (`https://toko.hendrasadewa.com`).

- **Brand Theme**: Botanical Teal (`data-brand="toko"`) from `@niwa/ui/styles/tokens.css`, with tenant-scoped `theme_config` overrides on `/store/[storeSlug]/*`.
- **Auth**: Store owners authenticate via Niwa SSO (`@niwa/auth`) on `/admin/*`. All `/store/*` routes and `/` are 100% public.
- **API**: SSR reads via Cloudflare Service Binding `TOKO_API` (`src/lib/server-api.ts`); client mutations via `@niwa/api-client`.

<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->
