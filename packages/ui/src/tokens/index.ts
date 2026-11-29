import rawTokens from "./tokens.json";
import {
  DEFAULT_SPRING_SAMPLES,
  computeSettlingDurationMs,
  evaluateSpring,
  evaluateSpringState,
  sampleSpringCurve,
  solveSpring,
  type SpringSamplePoint,
  type SpringSolveResult,
} from "./spring-math";

export {
  DEFAULT_SPRING_SAMPLES,
  computeSettlingDurationMs,
  evaluateSpring,
  evaluateSpringState,
  sampleSpringCurve,
  solveSpring,
  type SpringSamplePoint,
  type SpringSolveResult,
};

export type NiwaBrand = "niwa" | "auth" | "preorder" | "toko";
export type NiwaMotionScheme = "expressive" | "standard";
export type MotionSpringName =
  | "fastSpatial"
  | "defaultSpatial"
  | "slowSpatial"
  | "fastEffects"
  | "defaultEffects"
  | "slowEffects";
export type MotionSpringCategory = "spatial" | "effects";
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

export interface MotionSpringSpec {
  readonly name: MotionSpringName;
  readonly label: string;
  readonly category: MotionSpringCategory;
  readonly cssVarPrefix: string;
  readonly stiffness: number;
  readonly damping: number;
  readonly durationMs: number;
  readonly usage: string;
}

export interface SpacingTokenMeta {
  step: string;
  rem: string;
  px: string;
  tailwind: string;
  usage: string;
}

export const COLOR_SCHEME_STORAGE_KEY = "niwa:color-scheme";
export const MOTION_SCHEME_STORAGE_KEY = "niwa:motion-scheme";
export const MOTION_SCHEME_CHANGE_EVENT = "niwa:motion-scheme-change";

// Build a primitive CSS variable -> uppercase hex lookup directly from tokens.json
const primitiveHexMap = new Map<string, string>();

for (const [paletteKey, palette] of Object.entries(rawTokens.primitives.brands)) {
  for (const [step, hex] of Object.entries(palette.scale)) {
    primitiveHexMap.set(`--niwa-${paletteKey}-${step}`, hex.toUpperCase());
  }
  const aliasHex = primitiveHexMap.get(palette.aliasSource);
  if (aliasHex) primitiveHexMap.set(palette.alias, aliasHex);
  if ("extraAliases" in palette && palette.extraAliases) {
    for (const [aliasVar, sourceVar] of Object.entries(palette.extraAliases)) {
      const targetHex = primitiveHexMap.get(sourceVar);
      if (targetHex) primitiveHexMap.set(aliasVar, targetHex);
    }
  }
}

for (const [cssVar, hex] of Object.entries(rawTokens.primitives.neutrals.light)) {
  primitiveHexMap.set(cssVar, hex.toUpperCase());
}
for (const [aliasVar, sourceVar] of Object.entries(rawTokens.primitives.neutrals.aliases)) {
  const targetHex = primitiveHexMap.get(sourceVar);
  if (targetHex) primitiveHexMap.set(aliasVar, targetHex);
}
for (const [cssVar, hex] of Object.entries(rawTokens.primitives.neutrals.dark)) {
  primitiveHexMap.set(cssVar, hex.toUpperCase());
}
for (const [group, modes] of Object.entries(rawTokens.primitives.status)) {
  for (const mode of ["light", "dark"] as const) {
    for (const [role, hex] of Object.entries(modes[mode])) {
      primitiveHexMap.set(`--niwa-${group}-${mode}-${role}`, hex.toUpperCase());
    }
  }
}

function resolveHex(refOrHex: string): string {
  if (refOrHex.startsWith("--")) {
    return primitiveHexMap.get(refOrHex) ?? refOrHex;
  }
  return refOrHex.toUpperCase();
}

function hydrateSwatches(
  list: ReadonlyArray<{
    name: string;
    step?: string;
    cssVar: string;
    role: string;
  }>
): readonly PaletteSwatch[] {
  return list.map((item) => ({
    name: item.name,
    ...(item.step ? { step: item.step as BrandSwatchStep } : {}),
    cssVar: item.cssVar,
    hex: resolveHex(item.cssVar),
    role: item.role,
  }));
}

/**
 * Core botanical swatches from the Niwa base brand (CALM / KIT).
 */
export const niwaCoreSwatches: readonly PaletteSwatch[] = hydrateSwatches(
  rawTokens.primitives.coreSwatches
);

/**
 * Normalized 5-step accent scale for Niwa Base (Sage).
 */
export const niwaAccentSwatches: readonly PaletteSwatch[] = hydrateSwatches(
  rawTokens.primitives.brands.sage.swatches
);

/**
 * Editorial terracotta accent swatches for the Auth app (CHAPTER / ONE).
 */
export const authAccentSwatches: readonly PaletteSwatch[] = hydrateSwatches(
  rawTokens.primitives.brands.terracotta.swatches
);

/**
 * Waterlily Pink accent swatches for the Preorder / Open-PO app.
 */
export const preorderAccentSwatches: readonly PaletteSwatch[] = hydrateSwatches(
  rawTokens.primitives.brands.waterlily.swatches
);

/**
 * Aizome Indigo accent swatches for the Toko micro-ecommerce app.
 */
export const tokoAccentSwatches: readonly PaletteSwatch[] = hydrateSwatches(
  rawTokens.primitives.brands.aizome.swatches
);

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
export const neutralSwatches: readonly PaletteSwatch[] = hydrateSwatches(
  rawTokens.primitives.neutralSwatches
);

/**
 * Explicit brand override contract: only these semantic tokens vary by `data-brand`.
 * All neutrals, surfaces, borders, status colors, typography, radii, and shadows are shared.
 */
export const brandOverrideContract = {
  overridden: rawTokens.semantic.brandTokenMeta.map((m) => m.cssVar),
  shared: rawTokens.semantic.brandOverrideContract.shared,
  dangerDisambiguation: rawTokens.semantic.brandOverrideContract.dangerDisambiguation,
} as const;

type BrandTokenKey = keyof typeof rawTokens.semantic.brands.niwa.tokens;

const sharedSemanticTokens: SemanticTokenMeta[] = Object.entries(
  rawTokens.semantic.shared
).map(([cssVar, meta]) => ({
  name: meta.name,
  category: meta.category as SemanticTokenCategory,
  cssVar,
  tailwindClass: meta.tailwindClass,
  lightHex: resolveHex(meta.light),
  darkHex: resolveHex(meta.dark),
  primitiveLight: meta.light,
  primitiveDark: meta.dark,
  usage: meta.usage,
}));

const brandSemanticTokens: SemanticTokenMeta[] = rawTokens.semantic.brandTokenMeta
  .filter((meta) => meta.documented)
  .map((meta) => {
    const key = meta.cssVar as BrandTokenKey;
    const niwaPair = rawTokens.semantic.brands.niwa.tokens[key];
    const authPair = rawTokens.semantic.brands.auth.tokens[key];
    const preorderPair = rawTokens.semantic.brands.preorder.tokens[key];
    const tokoPair = rawTokens.semantic.brands.toko.tokens[key];
    return {
      name: meta.name,
      category: "brand" as const,
      cssVar: meta.cssVar,
      tailwindClass: meta.tailwindClass,
      brandOverridden: true,
      lightHex: resolveHex(niwaPair.light),
      darkHex: resolveHex(niwaPair.dark),
      primitiveLight: niwaPair.light,
      primitiveDark: niwaPair.dark,
      authLightHex: resolveHex(authPair.light),
      authDarkHex: resolveHex(authPair.dark),
      authPrimitiveLight: authPair.light,
      authPrimitiveDark: authPair.dark,
      preorderLightHex: resolveHex(preorderPair.light),
      preorderDarkHex: resolveHex(preorderPair.dark),
      preorderPrimitiveLight: preorderPair.light,
      preorderPrimitiveDark: preorderPair.dark,
      tokoLightHex: resolveHex(tokoPair.light),
      tokoDarkHex: resolveHex(tokoPair.dark),
      tokoPrimitiveLight: tokoPair.light,
      tokoPrimitiveDark: tokoPair.dark,
      usage: meta.usage,
    };
  });

const statusSemanticTokens: SemanticTokenMeta[] = rawTokens.semantic.statusMeta.map(
  (meta) => {
    const primitiveLight = `--niwa-${meta.group}-light-${meta.role}`;
    const primitiveDark = `--niwa-${meta.group}-dark-${meta.role}`;
    return {
      name: meta.name,
      category: "status" as const,
      cssVar: meta.cssVar,
      tailwindClass: meta.tailwindClass,
      lightHex: resolveHex(primitiveLight),
      darkHex: resolveHex(primitiveDark),
      primitiveLight,
      primitiveDark,
      usage: meta.usage,
    };
  }
);

export const semanticTokens: readonly SemanticTokenMeta[] = [
  ...sharedSemanticTokens,
  ...brandSemanticTokens,
  ...statusSemanticTokens,
];

export const typographyScale: readonly TypographyScaleToken[] =
  rawTokens.scales.typography as readonly TypographyScaleToken[];

export const radiusTokens: readonly RadiusTokenMeta[] = rawTokens.scales.radii;

export const shadowTokens: readonly ShadowTokenMeta[] = rawTokens.scales.shadows.map(
  ({ name, cssVar, usage, darkBehavior }) => ({
    name,
    cssVar,
    usage,
    darkBehavior,
  })
);

export const motionTokens: readonly MotionTokenMeta[] = rawTokens.scales.motion;

type RawMotionSpringEntry = {
  readonly label: string;
  readonly cssVarPrefix: string;
  readonly damping: number;
  readonly stiffness: number;
  readonly category: string;
  readonly usage: string;
};

function buildMotionSchemeSpecs(
  scheme: Record<MotionSpringName, RawMotionSpringEntry>
): Record<MotionSpringName, MotionSpringSpec> {
  const buildSpec = (name: MotionSpringName): MotionSpringSpec => {
    const entry = scheme[name];
    return {
      name,
      label: entry.label,
      category: entry.category as MotionSpringCategory,
      cssVarPrefix: entry.cssVarPrefix,
      stiffness: entry.stiffness,
      damping: entry.damping,
      durationMs: computeSettlingDurationMs(entry.stiffness, entry.damping),
      usage: entry.usage,
    };
  };

  return {
    fastSpatial: buildSpec("fastSpatial"),
    defaultSpatial: buildSpec("defaultSpatial"),
    slowSpatial: buildSpec("slowSpatial"),
    fastEffects: buildSpec("fastEffects"),
    defaultEffects: buildSpec("defaultEffects"),
    slowEffects: buildSpec("slowEffects"),
  };
}

export const motionSchemes: Record<
  NiwaMotionScheme,
  Record<MotionSpringName, MotionSpringSpec>
> = {
  expressive: buildMotionSchemeSpecs(rawTokens.scales.motionSchemes.expressive),
  standard: buildMotionSchemeSpecs(rawTokens.scales.motionSchemes.standard),
};

export const spacingScale: readonly SpacingTokenMeta[] = rawTokens.scales.spacing;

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
    label: rawTokens.semantic.brands.niwa.label,
    subtitle: rawTokens.semantic.brands.niwa.subtitle,
    accentName: rawTokens.semantic.brands.niwa.accentName,
    swatchHex: resolveHex(rawTokens.semantic.brands.niwa.swatchRef),
    dataBrandAttr: rawTokens.semantic.brands.niwa.dataBrandAttr ?? undefined,
    primaryLight: resolveHex(rawTokens.semantic.brands.niwa.tokens["--primary"].light),
    primaryDark: resolveHex(rawTokens.semantic.brands.niwa.tokens["--primary"].dark),
    apps: rawTokens.semantic.brands.niwa.apps,
  },
  auth: {
    id: "auth",
    label: rawTokens.semantic.brands.auth.label,
    subtitle: rawTokens.semantic.brands.auth.subtitle,
    accentName: rawTokens.semantic.brands.auth.accentName,
    swatchHex: resolveHex(rawTokens.semantic.brands.auth.swatchRef),
    dataBrandAttr: rawTokens.semantic.brands.auth.dataBrandAttr ?? undefined,
    primaryLight: resolveHex(rawTokens.semantic.brands.auth.tokens["--primary"].light),
    primaryDark: resolveHex(rawTokens.semantic.brands.auth.tokens["--primary"].dark),
    apps: rawTokens.semantic.brands.auth.apps,
  },
  preorder: {
    id: "preorder",
    label: rawTokens.semantic.brands.preorder.label,
    subtitle: rawTokens.semantic.brands.preorder.subtitle,
    accentName: rawTokens.semantic.brands.preorder.accentName,
    swatchHex: resolveHex(rawTokens.semantic.brands.preorder.swatchRef),
    dataBrandAttr: rawTokens.semantic.brands.preorder.dataBrandAttr ?? undefined,
    primaryLight: resolveHex(rawTokens.semantic.brands.preorder.tokens["--primary"].light),
    primaryDark: resolveHex(rawTokens.semantic.brands.preorder.tokens["--primary"].dark),
    apps: rawTokens.semantic.brands.preorder.apps,
  },
  toko: {
    id: "toko",
    label: rawTokens.semantic.brands.toko.label,
    subtitle: rawTokens.semantic.brands.toko.subtitle,
    accentName: rawTokens.semantic.brands.toko.accentName,
    swatchHex: resolveHex(rawTokens.semantic.brands.toko.swatchRef),
    dataBrandAttr: rawTokens.semantic.brands.toko.dataBrandAttr ?? undefined,
    primaryLight: resolveHex(rawTokens.semantic.brands.toko.tokens["--primary"].light),
    primaryDark: resolveHex(rawTokens.semantic.brands.toko.tokens["--primary"].dark),
    apps: rawTokens.semantic.brands.toko.apps,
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

/**
 * Reads stored motion scheme preference safely (defaults to "expressive").
 */
export function getStoredMotionScheme(): NiwaMotionScheme {
  if (typeof window === "undefined") return "expressive";
  try {
    const raw = window.localStorage.getItem(MOTION_SCHEME_STORAGE_KEY);
    if (raw === "expressive" || raw === "standard") return raw;
  } catch {
    // Ignore storage access errors (e.g. restricted storage environments)
  }
  return "expressive";
}

/**
 * Syncs the document's `data-motion` attribute, localStorage, and notifies listeners.
 */
export function applyMotionScheme(scheme: NiwaMotionScheme): void {
  if (typeof document === "undefined") return;

  document.documentElement.setAttribute("data-motion", scheme);

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(MOTION_SCHEME_STORAGE_KEY, scheme);
    } catch {
      // Motion scheme still applies even if storage cannot persist
    }

    window.dispatchEvent(
      new CustomEvent<NiwaMotionScheme>(MOTION_SCHEME_CHANGE_EVENT, {
        detail: scheme,
      })
    );
  }
}
