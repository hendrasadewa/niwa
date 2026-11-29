export type NiwaBrand = "toko" | "auth";
export type GrowthStage = "Evergreen" | "Growing" | "Seedling";

export interface SocialLink {
  label: string;
  handle: string;
  href: string;
  external?: boolean;
}

export interface NiwaAppItem {
  slug: string;
  name: string;
  domain: string;
  url: string;
  category: string;
  stage: GrowthStage;
  tagline: string;
  description: string;
  /** Optional scoped `data-brand` override from `@niwa/ui/styles/tokens.css`. Omit for base Botanical Sage. */
  brand?: NiwaBrand;
  pigmentName: string;
}

export interface ArchitectureLayer {
  kicker: string;
  title: string;
  summary: string;
  items: readonly string[];
}

export interface AgentPractice {
  step: string;
  title: string;
  artifact: string;
  description: string;
}

export interface NowSection {
  title: string;
  items: readonly string[];
}

export interface PaletteSwatch {
  name: string;
  role: string;
  hex: string;
  tokenVar: string;
}

export const SITE_PROFILE = {
  name: "Hendra Sadewa",
  monogram: "Niwa",
  role: "Web Engineer",
  location: "Indonesia",
  heroKicker: "Personal Site & Digital Garden",
  heroHeadline: "Building calm, durable web software in a quiet garden of code.",
  heroSummary:
    "I'm Hendra Sadewa, a web engineer crafting TypeScript applications for the open web. Outside of my day work, I tend Niwa — a cohesive monorepo of small-batch web products powered by Cloudflare Workers, ATProto, and agent-assisted engineering.",
  aboutLead:
    "I care deeply about software that feels unhurried, respects its users' data, and remains joyful to maintain years after its first commit.",
  aboutParagraphs: [
    "Over the years I've worked across the modern web stack — TypeScript, React, Next.js, Node.js, and edge runtimes — focusing on clean architecture, resilient UI systems, and pragmatic developer experience.",
    "Niwa (庭 — Japanese for garden) started as a way to bring all of my personal web tools under one roof instead of scattering experiments across forgotten repositories. Every product shares the same calm botanical design tokens, a single Passkey-first identity provider, and strict layered API conventions.",
    "Today, Niwa is also my living laboratory for human-and-agent software engineering: structuring codebases, skills, and type-safe boundaries so AI coding agents can collaborate reliably without sacrificing craft or taste.",
  ],
  principles: [
    {
      title: "Calm by default",
      description:
        "Warm paper surfaces, deliberate typography, and restrained motion. Tools should quiet the room rather than compete for attention.",
    },
    {
      title: "Own your identity & data",
      description:
        "Self-hosted Passkey SSO across every subdomain, SQLite/D1 databases you can inspect, and open-protocol publishing on ATProto.",
    },
    {
      title: "One garden, strict boundaries",
      description:
        "Shared UI primitives, shared Zod contracts, and clean one-way API layers keep a growing multi-app monorepo legible for both humans and agents.",
    },
  ],
} as const;

export const SOCIAL_LINKS: readonly SocialLink[] = [
  {
    label: "Email",
    handle: "me@hendrasadewa.com",
    href: "mailto:me@hendrasadewa.com",
    external: false,
  },
  {
    label: "GitHub",
    handle: "github.com/hendrasadewa",
    href: "https://github.com/hendrasadewa",
    external: true,
  },
  {
    label: "Bluesky",
    handle: "@hendrasadewa.com",
    href: "https://bsky.app/profile/hendrasadewa.com",
    external: true,
  },
  {
    label: "LinkedIn",
    handle: "in/hendra-sadewa",
    href: "https://linkedin.com/in/hendra-sadewa",
    external: true,
  },
] as const;

export const NIWA_APPS: readonly NiwaAppItem[] = [
  {
    slug: "pustaka",
    name: "Pustaka",
    domain: "pustaka.hendrasadewa.com",
    url: "https://pustaka.hendrasadewa.com",
    category: "Reading & Library",
    stage: "Evergreen",
    tagline: "Personal & household library manager",
    description:
      "Catalog physical and digital books, share household shelves via invites, track reading progress, and keep quiet book notes.",
    pigmentName: "Botanical Sage",
  },
  {
    slug: "toko",
    name: "Toko",
    domain: "toko.hendrasadewa.com",
    url: "https://toko.hendrasadewa.com",
    category: "Micro-Commerce",
    stage: "Growing",
    tagline: "Multi-tenant storefronts & quota pre-orders",
    description:
      "Lightweight storefronts for independent sellers supporting ready-stock catalogs, quota-bound pre-order batches, guest checkout, and margin reporting.",
    brand: "toko",
    pigmentName: "Aizome Indigo",
  },
  {
    slug: "blog",
    name: "Blog",
    domain: "blog.hendrasadewa.com",
    url: "https://blog.hendrasadewa.com",
    category: "Writing & ATProto",
    stage: "Evergreen",
    tagline: "ATProto semi-micro-blogging & Markdown Studio",
    description:
      "Private D1 drafts, R2 inline media, and one-click publishing to Standard.site and Bluesky on the open AT Protocol.",
    pigmentName: "Botanical Sage",
  },
  {
    slug: "labs",
    name: "Labs",
    domain: "labs.hendrasadewa.com",
    url: "https://labs.hendrasadewa.com",
    category: "Experiments & Design",
    stage: "Seedling",
    tagline: "Interactive prototypes & design-token showcase",
    description:
      "A Vite SPA playground for browser-side experiments, local-first SQLite WASM tools, and live documentation of the @niwa/ui token system.",
    pigmentName: "Botanical Sage",
  },
  {
    slug: "auth",
    name: "Niwa Auth",
    domain: "auth.hendrasadewa.com",
    url: "https://auth.hendrasadewa.com",
    category: "Identity & SSO",
    stage: "Evergreen",
    tagline: "Standalone Passkey & ES256 JWKS identity provider",
    description:
      "One-key SSO across every *.hendrasadewa.com product with WebAuthn Passkeys, signed sessions, and multi-app RBAC.",
    brand: "auth",
    pigmentName: "Terracotta",
  },
] as const;

export const ARCHITECTURE_LAYERS: readonly ArchitectureLayer[] = [
  {
    kicker: "01 · Frontends",
    title: "Two Purpose-Built Web Archetypes",
    summary:
      "SEO-first product sites run on Next.js 16 + OpenNext on Cloudflare Workers; client-only portals run as Vite 8 + React Router SPAs on Static Assets.",
    items: [
      "Next.js 16 App Router (web, pustaka-web, toko-web, blog-web)",
      "Vite 8 Static SPAs (auth-web, labs)",
      "Tailwind CSS v4 + @niwa/ui botanical design tokens",
    ],
  },
  {
    kicker: "02 · Layered APIs",
    title: "Strict One-Way Hono + Drizzle Workers",
    summary:
      "Every backend service follows the same canonical layered architecture backed by Cloudflare D1 and R2, built on shared @niwa/api-core primitives.",
    items: [
      "routes → services → repositories → db (zero leaky imports)",
      "Per-request D1 injection & atomic db.batch() writes",
      "Worker Service Bindings for fast internal worker-to-worker calls",
    ],
  },
  {
    kicker: "03 · Shared Foundations",
    title: "One Monorepo, Shared Contracts",
    summary:
      "A pnpm workspace unifies UI primitives, ES256 JWKS auth verification, typed Fetch clients, and Zod v4 schemas across every app.",
    items: [
      "@niwa/ui — shared tokens, primitives & ColorSchemeToggle",
      "@niwa/auth — Passkey SSO & JWKS server verification",
      "@niwa/*-validators — single Zod v4 source of truth",
    ],
  },
] as const;

export const AGENT_WORKFLOW: readonly AgentPractice[] = [
  {
    step: "01",
    title: "Living Repository Maps",
    artifact: "AGENTS.md",
    description:
      "Root and per-app AGENTS.md files document every Worker, port, shared package, and convention so coding agents orient in seconds without guessing.",
  },
  {
    step: "02",
    title: "Reusable Domain Skills",
    artifact: ".agents/skills/*",
    description:
      "Repeatable engineering playbooks — like niwa-api-architecture — encode exact templates for routes, services, repositories, error catalogs, and D1 migrations.",
  },
  {
    step: "03",
    title: "Machine-Checkable Contracts",
    artifact: "Zod v4 + Strict TS",
    description:
      "Shared @niwa/*-validators schemas, strict TypeScript (noUncheckedIndexedAccess), and @niwa/ui tokens constrain agent output so every new app feels native to Niwa.",
  },
  {
    step: "04",
    title: "Human Taste + Automated Gates",
    artifact: "Plan → Verify → Deploy",
    description:
      "Design decisions stay human-led through interactive planning, while typechecks, Drizzle migrations, and path-filtered GitHub Actions safely ship each Worker to Cloudflare.",
  },
] as const;

export const NOW_CONTENT = {
  lastUpdated: "November 2026",
  intro:
    "Inspired by Derek Sivers' /now movement — a snapshot of what I'm actively building, reading, and tending right now.",
  sections: [
    {
      title: "Building in Niwa",
      items: [
        "Rebuilding hendrasadewa.com inside the Niwa monorepo to unify my personal site with the ecosystem.",
        "Iterating on Toko's multi-tenant storefronts, quota-bound pre-order batches, and seller reporting.",
        "Refining shared @niwa/ui primitives and agent skills so shipping a new product stays calm and repeatable.",
      ],
    },
    {
      title: "Writing & Open Web",
      items: [
        "Publishing engineering notes and micro-essays on blog.hendrasadewa.com via ATProto (Standard.site) and Bluesky.",
        "Documenting practical patterns for Cloudflare Workers, D1, and human-in-the-loop agentic development.",
      ],
    },
    {
      title: "Reading & Tending",
      items: [
        "Logging books and household shelves in Pustaka.",
        "Keeping software small, fast, and pleasant to use on both desktop and mobile.",
      ],
    },
  ] as readonly NowSection[],
} as const;

export const COLOPHON_PALETTE: readonly PaletteSwatch[] = [
  {
    name: "Botanical Sage",
    role: "Niwa base primary (Pustaka, Blog, Labs, Web)",
    hex: "#6B7F6E",
    tokenVar: "--niwa-sage-500",
  },
  {
    name: "Aizome Indigo",
    role: "Toko commerce accent",
    hex: "#587496",
    tokenVar: "--niwa-aizome-500",
  },
  {
    name: "Terracotta",
    role: "Niwa Auth identity accent",
    hex: "#B85535",
    tokenVar: "--niwa-terracotta-500",
  },
  {
    name: "Waterlily Pink",
    role: "Pre-order craft accent",
    hex: "#D48C9E",
    tokenVar: "--niwa-waterlily-500",
  },
  {
    name: "Warm Canvas",
    role: "Light paper background",
    hex: "#F7F3EC",
    tokenVar: "--niwa-canvas",
  },
  {
    name: "Botanical Charcoal",
    role: "Dark mode canvas",
    hex: "#161816",
    tokenVar: "--niwa-night-950",
  },
] as const;
