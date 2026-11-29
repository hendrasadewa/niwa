export type NiwaBrand = "niwa" | "auth" | "preorder" | "toko";
export type ColorSchemePreference = "system" | "light" | "dark";
export type ResolvedColorScheme = "light" | "dark";

export type BrandSwatchStep = "base" | "action" | "light" | "wash" | "deep";

export interface PaletteSwatch {
  name: string;
  step?: BrandSwatchStep;
  cssVar: string;
  hex: string;
  role: string;
}

export type SemanticTokenCategory =
  | "surface"
  | "ink"
  | "border"
  | "brand"
  | "status";

export interface SemanticTokenMeta {
  name: string;
  category: SemanticTokenCategory;
  cssVar: string;
  tailwindClass: string;
  lightHex: string;
  darkHex: string;
  primitiveLight: string;
  primitiveDark: string;
  brandOverridden?: boolean;
  authLightHex?: string;
  authDarkHex?: string;
  authPrimitiveLight?: string;
  authPrimitiveDark?: string;
  preorderLightHex?: string;
  preorderDarkHex?: string;
  preorderPrimitiveLight?: string;
  preorderPrimitiveDark?: string;
  tokoLightHex?: string;
  tokoDarkHex?: string;
  tokoPrimitiveLight?: string;
  tokoPrimitiveDark?: string;
  usage: string;
}

export interface TypographyScaleToken {
  name: string;
  family: "serif" | "sans" | "mono";
  sample: string;
  specs: string;
  className: string;
  note?: string;
}

export interface RadiusTokenMeta {
  name: string;
  cssVar: string;
  value: string;
  px: string;
  usage: string;
}

export interface ShadowTokenMeta {
  name: string;
  cssVar: string;
  usage: string;
  darkBehavior: string;
}

export interface MotionTokenMeta {
  name: string;
  cssVar: string;
  value: string;
  usage: string;
}

export interface SpacingTokenMeta {
  step: string;
  rem: string;
  px: string;
  tailwind: string;
  usage: string;
}

export const COLOR_SCHEME_STORAGE_KEY = "niwa:color-scheme";

/**
 * Core botanical swatches from the Niwa base brand (CALM / KIT).
 */
export const niwaCoreSwatches: readonly PaletteSwatch[] = [
  { name: "Sage", step: "base", cssVar: "--niwa-sage-500", hex: "#6B7F6E", role: "Signature botanical tone" },
  { name: "Moss", cssVar: "--niwa-sage-300", hex: "#A7B8A7", role: "Secondary botanical accent" },
  { name: "Mist", cssVar: "--niwa-sage-200", hex: "#D9E1D9", role: "Soft tinted fills & notifications" },
  { name: "Ivory", cssVar: "--niwa-ivory", hex: "#F4EFE8", role: "Warm secondary surface" },
  { name: "Sand", cssVar: "--niwa-sand-400", hex: "#C9BDAF", role: "Warm dividers & muted tracks" },
] as const;

/**
 * Normalized 5-step accent scale for Niwa Base (Sage).
 */
export const niwaAccentSwatches: readonly PaletteSwatch[] = [
  { name: "Sage 500", step: "base", cssVar: "--niwa-sage-500", hex: "#6B7F6E", role: "Signature botanical swatch" },
  { name: "Sage 600", step: "action", cssVar: "--niwa-sage-600", hex: "#556B59", role: "Light primary CTA (5.45:1)" },
  { name: "Sage 400", step: "light", cssVar: "--niwa-sage-400", hex: "#92AD96", role: "Dark primary CTA (7.27:1)" },
  { name: "Sage 100", step: "wash", cssVar: "--niwa-sage-100", hex: "#E3EAE3", role: "Light soft pill & highlight" },
  { name: "Sage 900", step: "deep", cssVar: "--niwa-sage-900", hex: "#1F2B21", role: "Dark soft botanical surface" },
] as const;

/**
 * Editorial terracotta accent swatches for the Auth app (CHAPTER / ONE).
 */
export const authAccentSwatches: readonly PaletteSwatch[] = [
  { name: "Terracotta 500", step: "base", cssVar: "--niwa-terracotta-500", hex: "#B85535", role: "Auth signature accent" },
  { name: "Terracotta 600", step: "action", cssVar: "--niwa-terracotta-600", hex: "#AD4D2E", role: "Light primary CTA (5.11:1)" },
  { name: "Terracotta 300", step: "light", cssVar: "--niwa-terracotta-300", hex: "#DE8262", role: "Dark primary CTA (6.53:1)" },
  { name: "Terracotta 100", step: "wash", cssVar: "--niwa-terracotta-100", hex: "#F4E4DC", role: "Light soft pill & highlight" },
  { name: "Terracotta 900", step: "deep", cssVar: "--niwa-terracotta-900", hex: "#33201A", role: "Dark soft surface" },
] as const;

/**
 * Waterlily Pink accent swatches for the Preorder / Open-PO app.
 */
export const preorderAccentSwatches: readonly PaletteSwatch[] = [
  { name: "Waterlily 500", step: "base", cssVar: "--niwa-waterlily-500", hex: "#D48C9E", role: "Preorder signature soft pink" },
  { name: "Waterlily 600", step: "action", cssVar: "--niwa-waterlily-600", hex: "#A8546C", role: "Light primary CTA (4.77:1)" },
  { name: "Waterlily 300", step: "light", cssVar: "--niwa-waterlily-300", hex: "#E5A4B4", role: "Dark primary CTA (8.83:1)" },
  { name: "Waterlily 100", step: "wash", cssVar: "--niwa-waterlily-100", hex: "#F6E6EA", role: "Light soft pill & highlight" },
  { name: "Waterlily 900", step: "deep", cssVar: "--niwa-waterlily-900", hex: "#301E24", role: "Dark soft petal surface" },
] as const;

/**
 * Aizome Indigo accent swatches for the Toko micro-ecommerce app.
 */
export const tokoAccentSwatches: readonly PaletteSwatch[] = [
  { name: "Aizome 500", step: "base", cssVar: "--niwa-aizome-500", hex: "#587496", role: "Toko signature botanical indigo" },
  { name: "Aizome 600", step: "action", cssVar: "--niwa-aizome-600", hex: "#3E5673", role: "Light primary CTA (7.12:1)" },
  { name: "Aizome 300", step: "light", cssVar: "--niwa-aizome-300", hex: "#9AB6D6", role: "Dark primary CTA (8.52:1)" },
  { name: "Aizome 100", step: "wash", cssVar: "--niwa-aizome-100", hex: "#E8EEF5", role: "Light soft pill & highlight" },
  { name: "Aizome 900", step: "deep", cssVar: "--niwa-aizome-900", hex: "#1B2430", role: "Dark soft indigo surface" },
] as const;

/**
 * Unified lookup of normalized 5-step accent palettes (base / action / light / wash / deep) per brand.
 */
export const brandAccentPalettes: Record<NiwaBrand, readonly PaletteSwatch[]> = {
  niwa: niwaAccentSwatches,
  auth: authAccentSwatches,
  preorder: preorderAccentSwatches,
  toko: tokoAccentSwatches,
};

/**
 * Warm paper (light) and warm botanical charcoal (dark) neutral ramp.
 */
export const neutralSwatches: readonly PaletteSwatch[] = [
  { name: "Paper", cssVar: "--niwa-paper", hex: "#FCFBF8", role: "Light elevated card" },
  { name: "Canvas", cssVar: "--niwa-canvas", hex: "#F7F3EC", role: "Light page background" },
  { name: "Parchment", cssVar: "--niwa-parchment", hex: "#EBE5DA", role: "Light muted chips & tracks" },
  { name: "Stone", cssVar: "--niwa-stone-600", hex: "#5C5852", role: "Light muted body ink" },
  { name: "Ink", cssVar: "--niwa-ink-900", hex: "#1E2420", role: "Light primary ink" },
  { name: "Night Canvas", cssVar: "--niwa-night-950", hex: "#161816", role: "Dark page background" },
  { name: "Night Card", cssVar: "--niwa-night-900", hex: "#1E211E", role: "Dark elevated card" },
  { name: "Night Mist", cssVar: "--niwa-night-50", hex: "#F2EFE9", role: "Dark primary ink" },
] as const;

/**
 * Explicit brand override contract: only these semantic tokens vary by `data-brand`.
 * All neutrals, surfaces, borders, status colors, typography, radii, and shadows are shared.
 */
export const brandOverrideContract = {
  overridden: [
    "--primary",
    "--primary-hover",
    "--primary-foreground",
    "--primary-soft",
    "--primary-soft-foreground",
    "--primary-swatch",
    "--secondary-accent",
    "--ring",
  ] as const,
  shared: [
    "Neutrals (--background, --surface, --surface-muted, --surface-subtle, --foreground, --muted-foreground)",
    "Borders & tracks (--border, --input, --border-strong, --track)",
    "Status colors (--success*, --warning*, --danger*, --info*)",
    "Typography, radii, elevation shadows & motion",
  ] as const,
  dangerDisambiguation:
    "Auth (Terracotta) and Preorder (Waterlily) sit warm/red-adjacent to Danger (#B43C35). Never communicate errors by color alone: pair --danger-soft / --danger-border with explicit error icons, role='alert', and clear error copy.",
} as const;

export const semanticTokens: readonly SemanticTokenMeta[] = [
  // Surfaces
  {
    name: "Background",
    category: "surface",
    cssVar: "--background",
    tailwindClass: "bg-background",
    lightHex: "#F7F3EC",
    darkHex: "#161816",
    primitiveLight: "--niwa-canvas",
    primitiveDark: "--niwa-night-950",
    usage: "Viewport & page canvas",
  },
  {
    name: "Surface",
    category: "surface",
    cssVar: "--surface",
    tailwindClass: "bg-surface",
    lightHex: "#FCFBF8",
    darkHex: "#1E211E",
    primitiveLight: "--niwa-paper",
    primitiveDark: "--niwa-night-900",
    usage: "Elevated cards, sheets, popovers",
  },
  {
    name: "Surface Muted",
    category: "surface",
    cssVar: "--surface-muted",
    tailwindClass: "bg-surface-muted",
    lightHex: "#F4EFE8",
    darkHex: "#252925",
    primitiveLight: "--niwa-ivory",
    primitiveDark: "--niwa-night-850",
    usage: "Recessed inputs, secondary panels",
  },
  {
    name: "Surface Subtle",
    category: "surface",
    cssVar: "--surface-subtle",
    tailwindClass: "bg-surface-subtle",
    lightHex: "#EBE5DA",
    darkHex: "#2E332E",
    primitiveLight: "--niwa-parchment",
    primitiveDark: "--niwa-night-800",
    usage: "Inactive filter chips, subtle hover fills",
  },

  // Ink
  {
    name: "Foreground",
    category: "ink",
    cssVar: "--foreground",
    tailwindClass: "text-foreground",
    lightHex: "#1E2420",
    darkHex: "#F2EFE9",
    primitiveLight: "--niwa-ink-900",
    primitiveDark: "--niwa-night-50",
    usage: "Primary headings & body copy",
  },
  {
    name: "Muted Foreground",
    category: "ink",
    cssVar: "--muted-foreground",
    tailwindClass: "text-muted-foreground",
    lightHex: "#5C5852",
    darkHex: "#ABA69D",
    primitiveLight: "--niwa-stone-600",
    primitiveDark: "--niwa-night-300",
    usage: "Captions, metadata, helper copy",
  },

  // Borders & tracks
  {
    name: "Border",
    category: "border",
    cssVar: "--border",
    tailwindClass: "border-border",
    lightHex: "#E5DDD2",
    darkHex: "#2E332E",
    primitiveLight: "--niwa-sand-200",
    primitiveDark: "--niwa-night-800",
    usage: "Card hairlines & section dividers",
  },
  {
    name: "Input Border",
    category: "border",
    cssVar: "--input",
    tailwindClass: "border-input",
    lightHex: "#D8CFC2",
    darkHex: "#3C423C",
    primitiveLight: "--niwa-sand-300",
    primitiveDark: "--niwa-night-700",
    usage: "Form control resting borders",
  },
  {
    name: "Border Strong",
    category: "border",
    cssVar: "--border-strong",
    tailwindClass: "border-border-strong",
    lightHex: "#8B8175",
    darkHex: "#6C716B",
    primitiveLight: "--niwa-stone-500",
    primitiveDark: "--niwa-night-500",
    usage: "Accessible 3:1 control outlines & checkboxes",
  },
  {
    name: "Track",
    category: "border",
    cssVar: "--track",
    tailwindClass: "bg-track",
    lightHex: "#EBE5DA",
    darkHex: "#2C312C",
    primitiveLight: "--niwa-parchment",
    primitiveDark: "#2C312C",
    usage: "Progress bars & switch off-state tracks",
  },

  // Brand-overridden interactive accents
  {
    name: "Primary",
    category: "brand",
    cssVar: "--primary",
    tailwindClass: "bg-primary",
    brandOverridden: true,
    lightHex: "#556B59",
    darkHex: "#92AD96",
    primitiveLight: "--niwa-sage-600",
    primitiveDark: "--niwa-sage-400",
    authLightHex: "#AD4D2E",
    authDarkHex: "#DE8262",
    authPrimitiveLight: "--niwa-terracotta-600",
    authPrimitiveDark: "--niwa-terracotta-300",
    preorderLightHex: "#A8546C",
    preorderDarkHex: "#E5A4B4",
    preorderPrimitiveLight: "--niwa-waterlily-600",
    preorderPrimitiveDark: "--niwa-waterlily-300",
    tokoLightHex: "#3E5673",
    tokoDarkHex: "#9AB6D6",
    tokoPrimitiveLight: "--niwa-aizome-600",
    tokoPrimitiveDark: "--niwa-aizome-300",
    usage: "Primary CTA, active segment, checked controls",
  },
  {
    name: "Primary Hover",
    category: "brand",
    cssVar: "--primary-hover",
    tailwindClass: "hover:bg-primary-hover",
    brandOverridden: true,
    lightHex: "#475B4B",
    darkHex: "#A7BFA9",
    primitiveLight: "--niwa-sage-700",
    primitiveDark: "#A7BFA9",
    authLightHex: "#943F24",
    authDarkHex: "#E8967A",
    authPrimitiveLight: "--niwa-terracotta-700",
    authPrimitiveDark: "--niwa-terracotta-400",
    preorderLightHex: "#8F4258",
    preorderDarkHex: "#EEBAC7",
    preorderPrimitiveLight: "--niwa-waterlily-700",
    preorderPrimitiveDark: "--niwa-waterlily-400",
    tokoLightHex: "#30455E",
    tokoDarkHex: "#B2C8E1",
    tokoPrimitiveLight: "--niwa-aizome-700",
    tokoPrimitiveDark: "--niwa-aizome-400",
    usage: "Primary button hover state",
  },
  {
    name: "Primary Foreground",
    category: "brand",
    cssVar: "--primary-foreground",
    tailwindClass: "text-primary-foreground",
    brandOverridden: true,
    lightHex: "#FAF8F5",
    darkHex: "#141A15",
    primitiveLight: "#FAF8F5",
    primitiveDark: "--niwa-sage-950",
    authLightHex: "#FAF8F5",
    authDarkHex: "#1D120E",
    authPrimitiveLight: "#FAF8F5",
    authPrimitiveDark: "--niwa-terracotta-950",
    preorderLightHex: "#FAF8F5",
    preorderDarkHex: "#221217",
    preorderPrimitiveLight: "#FAF8F5",
    preorderPrimitiveDark: "--niwa-waterlily-950",
    tokoLightHex: "#FAF8F5",
    tokoDarkHex: "#121821",
    tokoPrimitiveLight: "#FAF8F5",
    tokoPrimitiveDark: "--niwa-aizome-950",
    usage: "High-contrast ink on --primary fills",
  },
  {
    name: "Primary Soft",
    category: "brand",
    cssVar: "--primary-soft",
    tailwindClass: "bg-primary-soft",
    brandOverridden: true,
    lightHex: "#E3EAE3",
    darkHex: "#212E23",
    primitiveLight: "--niwa-sage-100",
    primitiveDark: "#212E23",
    authLightHex: "#F4E4DC",
    authDarkHex: "#33201A",
    authPrimitiveLight: "--niwa-terracotta-100",
    authPrimitiveDark: "--niwa-terracotta-900",
    preorderLightHex: "#F6E6EA",
    preorderDarkHex: "#301E24",
    preorderPrimitiveLight: "--niwa-waterlily-100",
    preorderPrimitiveDark: "--niwa-waterlily-900",
    tokoLightHex: "#E8EEF5",
    tokoDarkHex: "#1B2430",
    tokoPrimitiveLight: "--niwa-aizome-100",
    tokoPrimitiveDark: "--niwa-aizome-900",
    usage: "Tinted notifications, badges, soft callouts",
  },
  {
    name: "Primary Soft Foreground",
    category: "brand",
    cssVar: "--primary-soft-foreground",
    tailwindClass: "text-primary-soft-foreground",
    brandOverridden: true,
    lightHex: "#2D3D30",
    darkHex: "#C7D9C9",
    primitiveLight: "--niwa-sage-800",
    primitiveDark: "#C7D9C9",
    authLightHex: "#6E2E19",
    authDarkHex: "#F0B19B",
    authPrimitiveLight: "--niwa-terracotta-800",
    authPrimitiveDark: "#F0B19B",
    preorderLightHex: "#6F2F42",
    preorderDarkHex: "#F3C6D1",
    preorderPrimitiveLight: "--niwa-waterlily-800",
    preorderPrimitiveDark: "#F3C6D1",
    tokoLightHex: "#233347",
    tokoDarkHex: "#C5D7EC",
    tokoPrimitiveLight: "--niwa-aizome-800",
    tokoPrimitiveDark: "#C5D7EC",
    usage: "Ink on --primary-soft tinted surfaces",
  },
  {
    name: "Focus Ring",
    category: "brand",
    cssVar: "--ring",
    tailwindClass: "outline-ring",
    brandOverridden: true,
    lightHex: "#556B59",
    darkHex: "#92AD96",
    primitiveLight: "--niwa-sage-600",
    primitiveDark: "--niwa-sage-400",
    authLightHex: "#AD4D2E",
    authDarkHex: "#DE8262",
    authPrimitiveLight: "--niwa-terracotta-600",
    authPrimitiveDark: "--niwa-terracotta-300",
    preorderLightHex: "#A8546C",
    preorderDarkHex: "#E5A4B4",
    preorderPrimitiveLight: "--niwa-waterlily-600",
    preorderPrimitiveDark: "--niwa-waterlily-300",
    tokoLightHex: "#3E5673",
    tokoDarkHex: "#9AB6D6",
    tokoPrimitiveLight: "--niwa-aizome-600",
    tokoPrimitiveDark: "--niwa-aizome-300",
    usage: "Keyboard focus-visible outlines across controls",
  },

  // Status (shared across all brands)
  {
    name: "Success",
    category: "status",
    cssVar: "--success",
    tailwindClass: "bg-success",
    lightHex: "#4B7353",
    darkHex: "#7FB38A",
    primitiveLight: "--niwa-success-light-solid",
    primitiveDark: "--niwa-success-dark-solid",
    usage: "Success indicator dots & status icons",
  },
  {
    name: "Success Soft",
    category: "status",
    cssVar: "--success-soft",
    tailwindClass: "bg-success-soft",
    lightHex: "#E4EDE5",
    darkHex: "#1B2A1E",
    primitiveLight: "--niwa-success-light-bg",
    primitiveDark: "--niwa-success-dark-bg",
    usage: "Success badge & alert surfaces",
  },
  {
    name: "Success Foreground",
    category: "status",
    cssVar: "--success-foreground",
    tailwindClass: "text-success-foreground",
    lightHex: "#2C5536",
    darkHex: "#9BC7A4",
    primitiveLight: "--niwa-success-light-fg",
    primitiveDark: "--niwa-success-dark-fg",
    usage: "Success alert & badge copy",
  },
  {
    name: "Warning",
    category: "status",
    cssVar: "--warning",
    tailwindClass: "bg-warning",
    lightHex: "#B47B26",
    darkHex: "#D9AB5B",
    primitiveLight: "--niwa-warning-light-solid",
    primitiveDark: "--niwa-warning-dark-solid",
    usage: "Warning indicator dots & status icons",
  },
  {
    name: "Warning Soft",
    category: "status",
    cssVar: "--warning-soft",
    tailwindClass: "bg-warning-soft",
    lightHex: "#F7ECD8",
    darkHex: "#2C2314",
    primitiveLight: "--niwa-warning-light-bg",
    primitiveDark: "--niwa-warning-dark-bg",
    usage: "Warning badge & alert surfaces",
  },
  {
    name: "Warning Foreground",
    category: "status",
    cssVar: "--warning-foreground",
    tailwindClass: "text-warning-foreground",
    lightHex: "#704910",
    darkHex: "#E6BF7A",
    primitiveLight: "--niwa-warning-light-fg",
    primitiveDark: "--niwa-warning-dark-fg",
    usage: "Warning alert & badge copy",
  },
  {
    name: "Danger",
    category: "status",
    cssVar: "--danger",
    tailwindClass: "bg-danger",
    lightHex: "#B43C35",
    darkHex: "#E0766E",
    primitiveLight: "--niwa-danger-light-solid",
    primitiveDark: "--niwa-danger-dark-solid",
    usage: "Destructive indicators, invalid borders & error icons",
  },
  {
    name: "Danger Soft",
    category: "status",
    cssVar: "--danger-soft",
    tailwindClass: "bg-danger-soft",
    lightHex: "#F8E5E3",
    darkHex: "#301A19",
    primitiveLight: "--niwa-danger-light-bg",
    primitiveDark: "--niwa-danger-dark-bg",
    usage: "Danger buttons, badges & error alerts",
  },
  {
    name: "Danger Foreground",
    category: "status",
    cssVar: "--danger-foreground",
    tailwindClass: "text-danger-foreground",
    lightHex: "#8F2822",
    darkHex: "#F09B95",
    primitiveLight: "--niwa-danger-light-fg",
    primitiveDark: "--niwa-danger-dark-fg",
    usage: "Error copy & destructive button text",
  },
  {
    name: "Info",
    category: "status",
    cssVar: "--info",
    tailwindClass: "bg-info",
    lightHex: "#3A7596",
    darkHex: "#6DAECC",
    primitiveLight: "--niwa-info-light-solid",
    primitiveDark: "--niwa-info-dark-solid",
    usage: "Informational dots & status icons",
  },
  {
    name: "Info Soft",
    category: "status",
    cssVar: "--info-soft",
    tailwindClass: "bg-info-soft",
    lightHex: "#E2EEF4",
    darkHex: "#172730",
    primitiveLight: "--niwa-info-light-bg",
    primitiveDark: "--niwa-info-dark-bg",
    usage: "Info badge & alert surfaces",
  },
  {
    name: "Info Foreground",
    category: "status",
    cssVar: "--info-foreground",
    tailwindClass: "text-info-foreground",
    lightHex: "#1E4E68",
    darkHex: "#8FC4DF",
    primitiveLight: "--niwa-info-light-fg",
    primitiveDark: "--niwa-info-dark-fg",
    usage: "Info alert & badge copy",
  },
] as const;

export const typographyScale: readonly TypographyScaleToken[] = [
  {
    name: "Display Editorial",
    family: "serif",
    sample: "A little more wonder.",
    specs: "Playfair Display · 48px / 1.08 · -0.02em",
    className: "font-serif text-4xl sm:text-5xl font-medium tracking-[-0.02em] leading-[1.08]",
  },
  {
    name: "Page Heading",
    family: "serif",
    sample: "Continue reading",
    specs: "Playfair Display · 30px / 1.18 · -0.015em",
    className: "font-serif text-3xl font-medium tracking-[-0.015em] leading-[1.18]",
  },
  {
    name: "Section Title",
    family: "serif",
    sample: "Calm, purposeful interfaces",
    specs: "Playfair Display · 22px / 1.25 · -0.01em",
    className: "font-serif text-[22px] font-medium tracking-[-0.01em] leading-snug",
  },
  {
    name: "Card / Subsection Title",
    family: "serif",
    sample: "Workspace preferences",
    specs: "Playfair Display · 18px / 1.3 · -0.01em",
    className: "font-serif text-lg font-medium tracking-[-0.01em] leading-snug",
    note: "Bridges 22px section titles and 15px body copy (used in Card headers).",
  },
  {
    name: "Kicker / Micro-label",
    family: "sans",
    sample: "01. COLOR PALETTE · NIWA / GARDEN",
    specs: "Open Sans · 11px / 1.4 · +0.16em · Uppercase",
    className: "font-sans text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground",
    note: "Decorative section labels only (6.39:1 light / 7.37:1 dark). Avoid for long prose or interactive hints.",
  },
  {
    name: "Body Copy",
    family: "sans",
    sample: "A quiet garden of tools crafted for calmer, more deliberate daily workflows across light and dark spaces.",
    specs: "Open Sans · 15px / 1.65 · Regular",
    className: "font-sans text-[15px] leading-[1.65]",
  },
  {
    name: "Small Body / Dense UI",
    family: "sans",
    sample: "Manage connected apps, active sessions, and passkey credentials.",
    specs: "Open Sans · 14px / 1.55 · Regular",
    className: "font-sans text-sm leading-relaxed",
    note: "Default for form inputs, list items, and card descriptions.",
  },
  {
    name: "UI Label / Caption",
    family: "sans",
    sample: "Updated 2 minutes ago · Chapter 12 of 18",
    specs: "Open Sans · 13px / 1.5 · Medium",
    className: "font-sans text-[13px] font-medium text-muted-foreground",
  },
  {
    name: "Token / Code",
    family: "mono",
    sample: "var(--primary) /* #556B59 -> #92AD96 */",
    specs: "System Monospace · 12px / 1.5 · tabular-nums for metrics",
    className: "font-mono text-xs tabular-nums",
    note: "Apply Tailwind `tabular-nums` on counters, percentages, prices, and table columns.",
  },
] as const;

export const radiusTokens: readonly RadiusTokenMeta[] = [
  { name: "xs", cssVar: "--radius-xs", value: "0.25rem", px: "4px", usage: "Micro indicators" },
  { name: "sm", cssVar: "--radius-sm", value: "0.375rem", px: "6px", usage: "Checkboxes, inline tags" },
  { name: "md", cssVar: "--radius-md", value: "0.75rem", px: "12px", usage: "Inputs, book covers, compact tiles" },
  { name: "lg", cssVar: "--radius-lg", value: "1rem", px: "16px", usage: "Alerts, toast notifications" },
  { name: "xl", cssVar: "--radius-xl", value: "1.25rem", px: "20px", usage: "Standard content cards" },
  { name: "2xl", cssVar: "--radius-2xl", value: "1.5rem", px: "24px", usage: "Showcase sheets, floating bars" },
  { name: "pill", cssVar: "--radius-pill", value: "9999px", px: "Full", usage: "Buttons, chips, search, toggles" },
] as const;

export const shadowTokens: readonly ShadowTokenMeta[] = [
  {
    name: "Card",
    cssVar: "--shadow-card",
    usage: "Default resting paper elevation",
    darkBehavior: "Subtle depth; elevation in dark mode relies primarily on surface stepping (--background -> --surface) + --border hairline.",
  },
  {
    name: "Elevated",
    cssVar: "--shadow-elevated",
    usage: "Floating panels, active sheets, popovers, BottomNav",
    darkBehavior: "Deeper ambient shadow paired with --surface / --surface-muted lift and --border.",
  },
  {
    name: "Inset",
    cssVar: "--shadow-inset",
    usage: "Recessed search bars, inputs & progress tracks",
    darkBehavior: "Dark inner top edge on --surface-muted / --track.",
  },
] as const;

export const motionTokens: readonly MotionTokenMeta[] = [
  { name: "Fast", cssVar: "--duration-fast", value: "150ms", usage: "Hover states, checkboxes, switches, focus transitions" },
  { name: "Normal", cssVar: "--duration-normal", value: "220ms", usage: "Panels, drawers, color-scheme crossfades" },
  { name: "Calm Ease", cssVar: "--ease-calm", value: "cubic-bezier(0.22, 1, 0.36, 1)", usage: "Standard botanical deceleration curve (guarded by prefers-reduced-motion)" },
] as const;

export const spacingScale: readonly SpacingTokenMeta[] = [
  { step: "1", rem: "0.25rem", px: "4px", tailwind: "gap-1 / p-1", usage: "Tight icon-badge offsets, micro gaps" },
  { step: "2", rem: "0.5rem", px: "8px", tailwind: "gap-2 / p-2", usage: "Inline chip & button groups" },
  { step: "3", rem: "0.75rem", px: "12px", tailwind: "gap-3 / p-3", usage: "Compact card padding, list row spacing" },
  { step: "4", rem: "1rem", px: "16px", tailwind: "gap-4 / p-4", usage: "Form field rhythm, mobile card padding" },
  { step: "6", rem: "1.5rem", px: "24px", tailwind: "gap-6 / p-6", usage: "Standard Card padding & grid gutters" },
  { step: "8", rem: "2rem", px: "32px", tailwind: "gap-8 / py-8", usage: "Section rhythm inside shells" },
  { step: "12", rem: "3rem", px: "48px", tailwind: "py-12 / space-y-12", usage: "Major page landmarks & hero breathing room" },
] as const;

export const brandThemes: Record<
  NiwaBrand,
  {
    id: NiwaBrand;
    label: string;
    subtitle: string;
    accentName: string;
    swatchHex: string;
    dataBrandAttr: string | undefined;
    primaryLight: string;
    primaryDark: string;
    apps: readonly string[];
  }
> = {
  niwa: {
    id: "niwa",
    label: "Niwa Base",
    subtitle: "Default across web, labs, pustaka, blog",
    accentName: "Sage",
    swatchHex: "#6B7F6E",
    dataBrandAttr: undefined,
    primaryLight: "#556B59",
    primaryDark: "#92AD96",
    apps: ["web", "pustaka-web", "blog-web", "labs"],
  },
  auth: {
    id: "auth",
    label: "Auth Accent",
    subtitle: 'Per-app override via data-brand="auth"',
    accentName: "Terracotta",
    swatchHex: "#B85535",
    dataBrandAttr: "auth",
    primaryLight: "#AD4D2E",
    primaryDark: "#DE8262",
    apps: ["auth-web"],
  },
  preorder: {
    id: "preorder",
    label: "Preorder",
    subtitle: 'Per-app override via data-brand="preorder"',
    accentName: "Waterlily Pink",
    swatchHex: "#D48C9E",
    dataBrandAttr: "preorder",
    primaryLight: "#A8546C",
    primaryDark: "#E5A4B4",
    apps: ["open-po-webapp"],
  },
  toko: {
    id: "toko",
    label: "Toko",
    subtitle: 'Per-app override via data-brand="toko"',
    accentName: "Aizome Indigo",
    swatchHex: "#587496",
    dataBrandAttr: "toko",
    primaryLight: "#3E5673",
    primaryDark: "#9AB6D6",
    apps: ["toko-web"],
  },
};

/**
 * Reads stored color-scheme preference safely (defaults to "system").
 */
export function getStoredColorScheme(): ColorSchemePreference {
  if (typeof window === "undefined") return "system";
  try {
    const raw = window.localStorage.getItem(COLOR_SCHEME_STORAGE_KEY);
    if (raw === "light" || raw === "dark") return raw;
  } catch {
    // Ignore storage access errors (e.g. restricted storage environments)
  }
  return "system";
}

/**
 * Resolves the effective color scheme given a preference and OS setting.
 */
export function resolveColorScheme(
  preference: ColorSchemePreference,
  systemPrefersDark: boolean
): ResolvedColorScheme {
  if (preference === "system") {
    return systemPrefersDark ? "dark" : "light";
  }
  return preference;
}

export const COLOR_SCHEME_CHANGE_EVENT = "niwa:color-scheme-change";

/**
 * Syncs the document's <meta name="color-scheme">, root attributes, and localStorage.
 */
export function applyColorScheme(preference: ColorSchemePreference): void {
  if (typeof document === "undefined") return;

  const metaContent = preference === "system" ? "light dark" : preference;
  let meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "color-scheme";
    document.head.appendChild(meta);
  }
  meta.content = metaContent;

  const root = document.documentElement;
  if (preference === "system") {
    root.removeAttribute("data-theme");
    root.classList.remove("dark", "light");
  } else {
    root.setAttribute("data-theme", preference);
    root.classList.toggle("dark", preference === "dark");
    root.classList.toggle("light", preference === "light");
  }

  try {
    if (preference === "system") {
      window.localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
    } else {
      window.localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, preference);
    }
  } catch {
    // Theme still applies even if storage cannot persist
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<ColorSchemePreference>(COLOR_SCHEME_CHANGE_EVENT, {
        detail: preference,
      })
    );
  }
}
