---
name: niwa-auth-security
description: >-
  First-party Niwa SSO authentication (@niwa/auth), multi-app RBAC/ACL
  (apps/auth-api), ES256 JWKS verification, HTTP security headers, safe media
  uploads, and monorepo security invariants across APIs, frontends, and CI.
  Use this skill whenever integrating SSO, modifying auth/RBAC/session/passkey
  code, adding public guest-tracking or file-upload endpoints, or reviewing
  security headers and CORS configuration.
---

# Niwa Auth & Security Invariants

Niwa uses a standalone Identity Provider (`apps/auth-api` + `apps/auth-web`) issuing ES256 JWTs verified via JWKS (`@niwa/auth/server`) and `__Host-niwa_session` SSO cookies. This skill codifies the auth architecture and non-negotiable security invariants established in the monorepo security audit.

## 1. Fast Context Lookup Map (Minimize Round-Trips)

| What you need | Exact path |
| :--- | :--- |
| SSO client (`createNiwaSsoClient`) | `packages/auth/src/client/index.ts` (`@niwa/auth/client`) |
| React SSO hook (`useNiwaSsoSession`) | `packages/auth/src/react/index.tsx` (`@niwa/auth/react`) |
| Backend ES256 JWKS verifier | `packages/auth/src/server/index.ts` (`@niwa/auth/server`) |
| Shared JWT & `SsoUserPayload` types | `packages/auth/src/types/index.ts` (`@niwa/auth/types`) |
| IdP middlewares (auth, CSRF, CORS, rate-limit, RBAC, session) | `apps/auth-api/src/middlewares/` |
| Shared RBAC & origin-CORS factories | `packages/api-core/src/middlewares/` (`@niwa/api-core/middlewares`) |
| Safe authenticated Blob media rendering | `apps/open-po-webapp/src/components/receipt-image.tsx` |
| SSR HTTP security headers reference | `apps/pustaka-web/next.config.ts` |
| SPA HTTP security headers reference | `apps/auth-web/public/_headers`, `apps/labs/public/_headers` |

## 2. Non-Negotiable Security Invariants

### A. Identity Provider (`apps/auth-api`)
1. **Strict platform admin scoping**: Platform admin actions (e.g., `/roles/grant`, ACL management) require the `auth-web:role-admin` role and `aud=auth-web`. Never allow cross-app admin fallthrough or auto-grant admin on public `/register`.
2. **Sessions & Passkeys**:
   - Enforce dual-plane session revocation, a 90-day maximum session lifetime, and PBKDF2 timing equalization on password checks.
   - Require WebAuthn User Verification (UV) and discoverable-only passkey login.
3. **Fail-closed origin, CSRF & rate limiting**:
   - Reject missing/untrusted `Origin` headers on state-changing IdP routes (fail closed).
   - Gate `localhost` origins strictly to development environments.
   - Keep rate limiting enabled on login, registration, and token endpoints.

### B. Resource APIs (`apps/*-api`)
1. **App-scoped JWT roles & CORS**:
   - Always verify ES256 JWTs via `@niwa/auth/server` (using the `AUTH_API` Service Binding in production) and check **app-scoped** roles/permissions (`app_roles[<appId>]`, `app_permissions[<appId>]`).
   - Always use `createOriginCorsMiddleware()` from `@niwa/api-core/middlewares` with explicit `ALLOWED_ORIGINS` in `wrangler.jsonc`. Never use wide-open `cors()`.
2. **Guest access & atomic quotas**:
   - Store guest tracking tokens hashed (`guest_access_token_hash`), never plaintext.
   - Require authentication on sensitive lookups (e.g., phone-number lookups) and never auto-link guest orders solely by unverified phone number.
   - Enforce stock/quota reservations atomically via D1 `db.batch([...])` conditional updates.
3. **Safe R2 file uploads & downloads**:
   - Never accept client-supplied R2 keys; generate keys server-side and enforce key-prefix checks on reads/deletes.
   - Validate image magic bytes (not just `Content-Type`), set `X-Content-Type-Options: nosniff`, and serve private receipts/proofs with `Cache-Control: private, no-store`.

### C. Frontends (`apps/*-web`, `auth-web`, `labs`) & `@niwa/api-client`
1. **Never put JWTs in URL query strings**:
   - Never use `?token=...` on `<img>`, `<a href>`, or media URLs. Fetch protected files via `Authorization: Bearer` (or `X-Guest-Order-Token`) and render via `URL.createObjectURL(blob)` with cleanup on unmount.
2. **Safe SSO & API client defaults**:
   - Configure `protectedPrefixes` in `useNiwaSsoSession(...)` for all authenticated route groups (e.g., `["/admin"]`, `["/seller"]`).
   - Keep `credentials: "same-origin"` in `@niwa/api-client` (only `auth-api` SSO endpoints use cross-origin credentials via `@niwa/auth/client`).
3. **HTTP security headers on every frontend**:
   - Archetype A (Next.js): export `async headers()` in `next.config.ts` with `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Strict-Transport-Security`.
   - Archetype B (Vite SPA): include `public/_headers` with the same headers (plus `Content-Security-Policy: frame-ancestors 'none'` for sensitive portals).
4. **Sanitize external links**: Validate user-provided URLs (`http:` / `https:` only) before rendering `<a href>` to prevent `javascript:` XSS.

> Read [references/checklist.md](./references/checklist.md) for copy-pasteable HTTP security header blocks and the authenticated Blob image component pattern.

## 3. Verification Checklist

Before finishing any auth, RBAC, upload, guest-tracking, or frontend security change:
1. Confirm `ALLOWED_ORIGINS` is explicitly configured in `wrangler.jsonc` (no `*` wildcard).
2. Confirm all protected routes verify app-scoped JWT roles/permissions and never leak `?token=` into URLs or logs.
3. Confirm all uploaded files validate magic bytes, use server-generated R2 keys, and return `X-Content-Type-Options: nosniff`.
4. Confirm every new or modified frontend ships HTTP security headers (`next.config.ts` `headers()` or `public/_headers`).
5. Run `pnpm typecheck` on all affected packages/apps.
