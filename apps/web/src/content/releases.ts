import type { NiwaBrand } from "@/content/site";

export interface NiwaRelease {
  version: string;
  date: string;
  title: string;
  summary: string;
  apps: readonly {
    name: string;
    brand?: NiwaBrand;
  }[];
  highlights: readonly string[];
}

export const NIWA_RELEASES: readonly NiwaRelease[] = [
  {
    version: "2026.11 · r4",
    date: "2026-11-29",
    title: "Niwa Home Rebuild & Universal UI Templates",
    summary:
      "Replaced the legacy personal website on hendrasadewa.com with @niwa/web, unified @niwa/ui/templates across every frontend, and standardized the botanical favicon and icon-only theme switcher.",
    apps: [{ name: "Web" }, { name: "@niwa/ui" }],
    highlights: [
      "Rebuilt hendrasadewa.com as Hendra Sadewa's personal home, live ATProto writing index, and Niwa architecture showcase.",
      "Added universal @niwa/ui/templates and migrated all web apps to shared botanical tokens and icon-only ColorSchemeToggle.",
      "Added build-time monorepo release & commit tracking at /releases.",
    ],
  },
  {
    version: "2026.11 · r3",
    date: "2026-11-29",
    title: "Toko Micro-Commerce & Local-First Labs",
    summary:
      "Launched the multi-tenant Toko commerce platform with Aizome Indigo tokens alongside local-first SQLite WASM tools in Labs.",
    apps: [
      { name: "Toko", brand: "toko" },
      { name: "Labs" },
      { name: "@niwa/ui" },
    ],
    highlights: [
      "Shipped toko-api, toko-web, and @niwa/toko-validators for storefronts, quota-bound pre-order batches, vouchers, and margin reporting.",
      "Added local-first WhatsApp Chat Analyzer in Labs powered by @niwa/sqlite-wasm and new @niwa/ui chat components.",
      "Introduced the Aizome Indigo (data-brand=\"toko\") botanical pigment scale.",
    ],
  },
  {
    version: "2026.11 · r2",
    date: "2026-11-28",
    title: "Media Optimization & Monorepo Security Hardening",
    summary:
      "Introduced client-side WebP cover compression in Pustaka and completed a monorepo-wide security remediation across auth, APIs, frontends, and CI.",
    apps: [{ name: "Pustaka" }, { name: "Niwa Auth", brand: "auth" }],
    highlights: [
      "Added @niwa/media client WebP compression and edge/browser caching for Pustaka book covers on R2.",
      "Hardened auth, APIs, frontends, and GitHub Actions deploy workflows across the monorepo.",
    ],
  },
  {
    version: "2026.11 · r1",
    date: "2026-11-25",
    title: "ATProto Blog & Pustaka Multi-Library Workspaces",
    summary:
      "Launched ATProto Standard.site publishing on blog.hendrasadewa.com and expanded Pustaka with shared household libraries and invite links.",
    apps: [{ name: "Blog" }, { name: "Pustaka" }],
    highlights: [
      "Shipped blog-api, blog-web, and Markdown Studio with D1 private drafts, R2 inline media, and Bluesky syndication.",
      "Added multi-library workspaces, membership invites, and book ownership tracking to Pustaka.",
      "Aligned all backend services on the canonical @niwa/api-core layered Hono + Drizzle architecture.",
    ],
  },
] as const;

export function formatReleaseDate(isoOrDate: string): string {
  const date = new Date(isoOrDate);
  if (Number.isNaN(date.getTime())) return isoOrDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}
