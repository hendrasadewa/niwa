# Niwa Labs Experiment — Patterns & Templates

---

## 1. Lazy-Loaded Demo Route (`apps/labs/src/main.tsx`)

```tsx
import { FullPageLoader } from "@niwa/ui/components";

// Inside createBrowserRouter([...]):
{
  path: "/demos/<slug>",
  HydrateFallback: FullPageLoader,
  lazy: async () => ({
    Component: (await import("./routes/<slug>")).default,
  }),
},
```

---

## 2. Landing Card Registration (`apps/labs/src/routes/home.tsx`)

```ts
// Inside LAB_DEMOS:
{
  to: "/demos/<slug>",
  title: "My Local-First Experiment",
  badge: { label: "OPFS + Worker", variant: "primary" as const },
  description: "Short 1–2 sentence summary of what this experiment tests.",
  tags: ["SQLite WASM", "@niwa/ui", "Local-First"],
},
```

---

## 3. `@niwa/sqlite-wasm` Client Usage

```ts
import { createSqliteWorkerClient } from "@niwa/sqlite-wasm/client";

export function createDemoDbClient() {
  const worker = new Worker(
    new URL("./demo-db.worker.ts", import.meta.url),
    { type: "module" }
  );

  return createSqliteWorkerClient({
    worker,
    dbName: "niwa-labs-<slug>.sqlite3",
  });
}
```

---

## 4. Vite Cross-Origin Isolation & 25 MiB Guard (`apps/labs/vite.config.ts`)

```ts
const crossOriginIsolationHeaders = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
};

function excludeOversizedWasm(): Plugin {
  return {
    name: "exclude-oversized-wasm",
    generateBundle(_options, bundle) {
      for (const fileName of Object.keys(bundle)) {
        if (/ort-wasm.*\.wasm$/.test(fileName)) {
          delete bundle[fileName];
        }
      }
    },
  };
}
```

Keep matching headers in `apps/labs/public/_headers` so production Cloudflare Static Assets serves OPFS-compatible headers:
```text
/*
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Embedder-Policy: require-corp
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(self), microphone=(), geolocation=()
  Strict-Transport-Security: max-age=31536000; includeSubDomains
```
