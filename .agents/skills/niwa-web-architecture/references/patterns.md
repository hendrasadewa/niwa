# Niwa Web Architecture — Canonical Patterns & Templates

Reference templates extracted from `apps/toko-web` (Archetype A: Next.js 16 + OpenNext) and `apps/auth-web` (Archetype B: Vite 8 + React Router v8 SPA).

---

## 1. Archetype A — Next.js 16 + OpenNext Configs

### `next.config.ts`
```ts
import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@niwa/ui",
    "@niwa/auth",
    "@niwa/api-client",
    "@niwa/media",
    "@niwa/<product>-validators",
  ],
};

initOpenNextCloudflareForDev();

export default nextConfig;
```

### `open-next.config.ts`
```ts
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig();
```

### `wrangler.jsonc` (Next.js + Service Binding)
```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "niwa-<product>-web",
  "main": ".open-next/worker.js",
  "compatibility_date": "2026-08-22",
  "compatibility_flags": ["nodejs_compat"],
  "routes": [
    {
      "pattern": "<product>.hendrasadewa.com",
      "custom_domain": true
    }
  ],
  "assets": {
    "directory": ".open-next/assets"
  },
  "services": [
    {
      "binding": "<PRODUCT>_API",
      "service": "niwa-<product>-api"
    }
  ],
  "vars": {
    "NEXT_PUBLIC_SITE_URL": "https://<product>.hendrasadewa.com",
    "NEXT_PUBLIC_API_URL": "https://<product>.api.hendrasadewa.com",
    "NEXT_PUBLIC_AUTH_API_URL": "https://auth.api.hendrasadewa.com",
    "NEXT_PUBLIC_AUTH_WEB_URL": "https://auth.hendrasadewa.com"
  }
}
```

---

## 2. Archetype A — Root Layout (`src/app/layout.tsx`)

```tsx
import type { Metadata, Viewport } from "next";
import { Open_Sans, Playfair_Display } from "next/font/google";
import Script from "next/script";
import { Toaster } from "@niwa/ui/primitives";
import { AuthProvider } from "@/providers/auth-provider";
import { QueryProvider } from "@/providers/query-provider";
import "./globals.css";

const playfairDisplay = Playfair_Display({
  variable: "--font-playfair-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const COLOR_SCHEME_INIT_SCRIPT = `try{var p=localStorage.getItem("niwa:color-scheme");if(p==="light"||p==="dark"){var m=document.querySelector('meta[name="color-scheme"]');if(m)m.content=p;document.documentElement.setAttribute("data-theme",p);document.documentElement.classList.add(p);}}catch(e){}`;

export const viewport: Viewport = {
  colorScheme: "light dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-brand="niwa"
      suppressHydrationWarning
      className={`${playfairDisplay.variable} ${openSans.variable} h-full antialiased`}
    >
      <head>
        <Script id="niwa-color-scheme-init" strategy="beforeInteractive">
          {COLOR_SCHEME_INIT_SCRIPT}
        </Script>
      </head>
      <body className="min-h-full flex flex-col overflow-x-clip bg-background font-sans text-foreground selection:bg-primary-soft selection:text-primary-soft-foreground">
        <QueryProvider>
          <AuthProvider>
            {children}
            <Toaster />
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
```

---

## 3. SSO, Browser API Client & `@niwa/media` Compression

### `src/lib/sso.ts`
```ts
import { createNiwaSsoClient } from "@niwa/auth/client";

export const APP_ID = "<product>";

export const ssoClient = createNiwaSsoClient({
  appId: APP_ID,
  authApiUrl: process.env.NEXT_PUBLIC_AUTH_API_URL,
  authWebUrl: process.env.NEXT_PUBLIC_AUTH_WEB_URL,
});
```

### `src/lib/api.ts`
```ts
import { ApiError, createApiClient, type RequestOptions } from "@niwa/api-client";
import { compressImage } from "@niwa/media";
import { ssoClient } from "./sso";

export { ApiError, type RequestOptions };

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  "http://localhost:<api-port>";

export const apiClient = createApiClient({
  baseUrl: API_BASE_URL,
  getAccessToken: () => ssoClient.getAccessToken(),
  refreshAccessToken: () => ssoClient.refreshAccessToken(),
});

export async function prepareImageFile(file: File, maxDimension = 1600): Promise<File> {
  try {
    const result = await compressImage(file, {
      maxWidth: maxDimension,
      maxHeight: maxDimension,
      initialQuality: 0.82,
    });
    return result.file;
  } catch {
    return file;
  }
}
```

### `src/lib/server-api.ts` (SSR Service Binding + Dev Fallback)
```ts
import { getCloudflareContext } from "@opennextjs/cloudflare";

const DEFAULT_API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  "http://localhost:<api-port>";

interface CloudflareEnvWithApi {
  MY_API?: {
    fetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  };
}

export async function fetchFromApi<T>(path: string): Promise<T | null> {
  let response: Response | null = null;

  try {
    const ctx = await getCloudflareContext({ async: true });
    const env = ctx.env as unknown as CloudflareEnvWithApi;
    if (env?.MY_API) {
      response = await env.MY_API.fetch(`https://my-api.internal${path}`, {
        headers: { Accept: "application/json" },
      });
    }
  } catch {
    // Local next dev / build — fall back to HTTP
  }

  if (!response) {
    try {
      response = await fetch(`${DEFAULT_API_URL}${path}`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
    } catch {
      return null;
    }
  }

  if (response.status === 404 || !response.ok) return null;
  return (await response.json()) as T;
}
```

---

## 4. Archetype B — Vite 8 + React Router v8 SPA Configs

### `vite.config.ts`
```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { host: "localhost", port: 3003, strictPort: true },
  preview: { host: "localhost", port: 3003, strictPort: true },
});
```

### `wrangler.jsonc` (Cloudflare Static Assets SPA)
```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "niwa-<app>",
  "compatibility_date": "2026-08-22",
  "routes": [
    {
      "pattern": "<app>.hendrasadewa.com",
      "custom_domain": true
    }
  ],
  "assets": {
    "directory": "dist",
    "not_found_handling": "single-page-application"
  }
}
```
