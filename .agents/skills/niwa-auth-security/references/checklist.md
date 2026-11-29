# Niwa Auth & Security — Reference Snippets

---

## 1. HTTP Security Headers — Next.js (`next.config.ts`)

```ts
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains",
  },
];

const nextConfig: NextConfig = {
  // ...transpilePackages
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};
```

*(Note: If an app legitimately uses camera barcode scanning like `apps/labs` book-scanner, scope `Permissions-Policy` to `camera=(self), microphone=(), geolocation=()`.)*

---

## 2. HTTP Security Headers — Vite SPA (`public/_headers`)

```text
/*
  Content-Security-Policy: frame-ancestors 'none'
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Strict-Transport-Security: max-age=31536000; includeSubDomains
```

---

## 3. Authenticated Private Media Rendering (No `?token=` in URLs)

```tsx
"use client";

import { useEffect, useState } from "react";

export function ProtectedImage({
  fetchBlob,
  alt,
  className,
}: {
  fetchBlob: () => Promise<Blob>;
  alt: string;
  className?: string;
}) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    fetchBlob()
      .then((blob) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setBlobUrl(createdUrl);
      })
      .catch(() => {
        if (active) setBlobUrl(null);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [fetchBlob]);

  if (!blobUrl) return null;
  return <img src={blobUrl} alt={alt} className={className} />;
}
```

---

## 4. Safe External Link Helper

```ts
export function sanitizeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
```
