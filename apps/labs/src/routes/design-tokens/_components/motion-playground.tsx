import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  Bell,
  ChevronDown,
  Eye,
  Gauge,
  Play,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  ColorSchemeToggle,
  Progress,
  Skeleton,
  Switch,
} from "@niwa/ui/components";
import { useToast } from "@niwa/ui/hooks";
import {
  Button as PrimitiveButton,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@niwa/ui/primitives";
import {
  motionSchemes,
  motionTokens,
  sampleSpringCurve,
  type MotionSpringName,
  type MotionSpringSpec,
  type NiwaMotionScheme,
} from "@niwa/ui/tokens";
import { DocSection, PreviewRow, PreviewSurface } from "./doc-blocks";
import { useDocsContext } from "../_lib/docs-context";

const SPATIAL_SPRINGS: readonly MotionSpringName[] = [
  "fastSpatial",
  "defaultSpatial",
  "slowSpatial",
];

const EFFECTS_SPRINGS: readonly MotionSpringName[] = [
  "fastEffects",
  "defaultEffects",
  "slowEffects",
];

const ALL_SPRINGS: readonly MotionSpringName[] = [
  ...SPATIAL_SPRINGS,
  ...EFFECTS_SPRINGS,
];

const SCHEME_OPTIONS: readonly { id: NiwaMotionScheme; label: string; summary: string }[] = [
  {
    id: "expressive",
    label: "Expressive",
    summary: "Playful spatial overshoot (ζ = 0.70–0.82) for consumer & editorial UI.",
  },
  {
    id: "standard",
    label: "Standard",
    summary: "Crisp, near-zero bounce (ζ = 0.90) for auth & dense admin consoles.",
  },
];

const REVEAL_ITEMS = [
  { title: "Fast Spatial", detail: "Switches, checkboxes, and tactile presses", delay: "0ms" },
  { title: "Default Spatial", detail: "Popovers, dropdown menus, and toasts", delay: "40ms" },
  { title: "Slow Spatial", detail: "Dialogs, progress bars, and layout reveals", delay: "80ms" },
  { title: "Effects Channel", detail: "Critically damped opacity, borders, and tints", delay: "120ms" },
] as const;

const REDUCED_MOTION_PREVIEW_CSS = `
[data-reduced-motion-preview="true"] .niwa-dialog-content[data-state="open"] {
  animation: niwa-overlay-in var(--spring-fast-effects-duration) var(--spring-fast-effects-ease) both;
}
[data-reduced-motion-preview="true"] .niwa-dialog-content[data-state="closed"] {
  animation: niwa-overlay-out var(--spring-fast-effects-duration) var(--spring-fast-effects-ease) both;
}
[data-reduced-motion-preview="true"] .niwa-popover-content[data-state="open"] {
  animation: niwa-overlay-in var(--spring-fast-effects-duration) var(--spring-fast-effects-ease) both;
}
[data-reduced-motion-preview="true"] .niwa-popover-content[data-state="closed"] {
  animation: niwa-overlay-out var(--spring-fast-effects-duration) var(--spring-fast-effects-ease) both;
}
[data-reduced-motion-preview="true"] .niwa-toast[data-state="open"] {
  animation: niwa-overlay-in var(--spring-default-effects-duration) var(--spring-default-effects-ease) both;
}
[data-reduced-motion-preview="true"] .niwa-toast[data-state="closed"],
[data-reduced-motion-preview="true"] .niwa-toast[data-swipe="end"] {
  animation: niwa-overlay-out var(--spring-fast-effects-duration) var(--spring-fast-effects-ease) both;
}
[data-reduced-motion-preview="true"] .niwa-toast[data-swipe="cancel"] {
  transition: transform var(--spring-fast-effects-duration) var(--spring-fast-effects-ease);
}
[data-reduced-motion-preview="true"] .niwa-reveal {
  animation-name: niwa-reveal-fade;
  animation-duration: var(--spring-default-effects-duration);
  animation-timing-function: var(--spring-default-effects-ease);
  animation-delay: 0ms;
  animation-fill-mode: both;
}
[data-reduced-motion-preview="true"] .niwa-skeleton-sheen {
  animation: none;
  background-image: none;
}
[data-reduced-motion-preview="true"] .niwa-icon-swap,
[data-reduced-motion-preview="true"] .niwa-badge-pop {
  animation: niwa-overlay-in var(--spring-fast-effects-duration) var(--spring-fast-effects-ease) both;
}
[data-reduced-motion-preview="true"] .niwa-btn-motion {
  transition:
    color var(--spring-fast-effects-duration) var(--spring-fast-effects-ease),
    background-color var(--spring-fast-effects-duration) var(--spring-fast-effects-ease),
    border-color var(--spring-fast-effects-duration) var(--spring-fast-effects-ease),
    box-shadow var(--spring-fast-effects-duration) var(--spring-fast-effects-ease),
    opacity var(--spring-fast-effects-duration) var(--spring-fast-effects-ease);
}
[data-reduced-motion-preview="true"] .niwa-card-interactive {
  transition:
    border-color var(--spring-fast-effects-duration) var(--spring-fast-effects-ease),
    box-shadow var(--spring-fast-effects-duration) var(--spring-fast-effects-ease);
}
[data-reduced-motion-preview="true"] .niwa-progress-fill {
  transition: width var(--spring-fast-effects-duration) var(--spring-fast-effects-ease);
}
[data-reduced-motion-preview="true"] .niwa-select-chevron {
  transition:
    transform var(--spring-fast-effects-duration) var(--spring-fast-effects-ease),
    rotate var(--spring-fast-effects-duration) var(--spring-fast-effects-ease);
}
[data-reduced-motion-preview="true"] .niwa-checkbox::before {
  transition: scale var(--spring-fast-effects-duration) var(--spring-fast-effects-ease);
}
[data-reduced-motion-preview="true"] .niwa-switch::before {
  transition:
    transform var(--spring-fast-effects-duration) var(--spring-fast-effects-ease),
    inline-size var(--spring-fast-effects-duration) var(--spring-fast-effects-ease),
    background-color var(--spring-fast-effects-duration) var(--spring-fast-effects-ease);
}
html[data-reduced-motion-preview="true"]::view-transition-group(*),
html[data-reduced-motion-preview="true"]::view-transition-old(*),
html[data-reduced-motion-preview="true"]::view-transition-new(*) {
  animation: none !important;
}
`;

interface SpringSvgData {
  readonly linePath: string;
  readonly areaPath: string;
  readonly targetY: number;
  readonly baselineY: number;
  readonly overshootPct: number;
}

function buildSpringSvgData(stiffness: number, damping: number): SpringSvgData {
  const width = 240;
  const padX = 10;
  const topY = 16;
  const baselineY = 84;
  const yMax = 1.08;
  const plotWidth = width - padX * 2;
  const plotHeight = baselineY - topY;

  const mapY = (val: number) => baselineY - (val / yMax) * plotHeight;
  const points = sampleSpringCurve(stiffness, damping, 48);

  let peak = 1;
  const coords = points.map((pt, index) => {
    if (pt.value > peak) peak = pt.value;
    const x = padX + (index / (points.length - 1)) * plotWidth;
    const y = mapY(pt.value);
    return { x, y };
  });

  const linePath = coords
    .map((pt, idx) => `${idx === 0 ? "M" : "L"}${pt.x.toFixed(2)},${pt.y.toFixed(2)}`)
    .join(" ");

  const first = coords[0] ?? { x: padX, y: baselineY };
  const last = coords[coords.length - 1] ?? { x: width - padX, y: baselineY };
  const areaPath = `${linePath} L${last.x.toFixed(2)},${baselineY} L${first.x.toFixed(2)},${baselineY} Z`;

  return {
    linePath,
    areaPath,
    targetY: mapY(1),
    baselineY,
    overshootPct: Math.max(0, (peak - 1) * 100),
  };
}

function getEffectiveDurationMs(
  spec: MotionSpringSpec,
  slowMo: boolean,
  effectiveReduced: boolean
): number {
  const scale = slowMo ? 4 : 1;
  if (effectiveReduced && spec.category === "spatial") {
    return (spec.name === "fastSpatial" ? 120 : 150) * scale;
  }
  return spec.durationMs * scale;
}

function computeSpringCssOverrides(
  scheme: NiwaMotionScheme,
  slowMo: boolean,
  effectiveReduced: boolean
): Record<string, string> {
  if (!slowMo && !effectiveReduced) {
    return {};
  }

  const overrides: Record<string, string> = {};
  const specs = motionSchemes[scheme];

  for (const name of ALL_SPRINGS) {
    const spec = specs[name];
    const durationMs = getEffectiveDurationMs(spec, slowMo, effectiveReduced);
    overrides[`${spec.cssVarPrefix}-duration`] = `${durationMs}ms`;
    if (effectiveReduced && spec.category === "spatial") {
      overrides[`${spec.cssVarPrefix}-ease`] = "ease-out";
    }
  }

  return overrides;
}

function SpringMatrixCard({
  spec,
  active,
  slowMo,
  effectiveReduced,
  onToggle,
}: {
  spec: MotionSpringSpec;
  active: boolean;
  slowMo: boolean;
  effectiveReduced: boolean;
  onToggle: () => void;
}) {
  const svgData = useMemo(
    () => buildSpringSvgData(spec.stiffness, spec.damping),
    [spec.stiffness, spec.damping]
  );

  const effectiveDuration = getEffectiveDurationMs(spec, slowMo, effectiveReduced);
  const isSpatialReduced = effectiveReduced && spec.category === "spatial";

  return (
    <div className="flex flex-col justify-between gap-3.5 rounded-[var(--radius-xl)] border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-serif text-base font-medium text-foreground">{spec.label}</h3>
          <Badge variant={spec.category === "spatial" ? "primary" : "info"}>
            {spec.category === "spatial" ? "Spatial" : "Effects"}
          </Badge>
        </div>
        <code className="block font-mono text-[11px] text-muted-foreground">
          {spec.cssVarPrefix}-*
        </code>
        <p className="text-xs leading-relaxed text-muted-foreground">{spec.usage}</p>
      </div>

      {/* Live race track */}
      <div className="space-y-1.5">
        <div
          className="relative flex h-9 w-full items-center overflow-hidden rounded-full border border-border bg-track px-2"
          style={{ containerType: "inline-size" }}
        >
          {!effectiveReduced && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1.5 bottom-1.5 w-px border-l border-dashed border-muted-foreground/60"
              style={{ left: "calc(100cqw - 1rem)" }}
            />
          )}
          <span
            aria-hidden="true"
            className="h-6 w-6 shrink-0 rounded-full bg-primary shadow-[var(--shadow-card)]"
            style={
              effectiveReduced
                ? {
                    transform: "none",
                    opacity: active ? 1 : 0.2,
                    transitionProperty: "opacity",
                    transitionDuration: `var(${spec.cssVarPrefix}-duration)`,
                    transitionTimingFunction: `var(${spec.cssVarPrefix}-ease)`,
                  }
                : {
                    transform: active
                      ? "translateX(calc(100cqw - 2.25rem))"
                      : "translateX(0px)",
                    transitionProperty: "transform",
                    transitionDuration: `var(${spec.cssVarPrefix}-duration)`,
                    transitionTimingFunction: `var(${spec.cssVarPrefix}-ease)`,
                  }
            }
          />
          {effectiveReduced && (
            <span className="ml-3 text-[11px] font-medium text-muted-foreground">
              Opacity fade only
            </span>
          )}
        </div>
      </div>

      {/* Inline SVG spring curve */}
      <div className="rounded-[var(--radius-lg)] border border-border bg-surface-muted/60 p-2.5">
        <div className="mb-1 flex items-center justify-between text-[10px] font-mono text-muted-foreground">
          <span>y = 1.0 target</span>
          <span>
            {isSpatialReduced
              ? "reduced: ease-out fade"
              : svgData.overshootPct > 0.05
                ? `+${svgData.overshootPct.toFixed(1)}% overshoot`
                : "0.0% overshoot"}
          </span>
        </div>
        <svg
          viewBox="0 0 240 96"
          className="h-20 w-full overflow-visible"
          role="img"
          aria-label={`${spec.label} spring curve: stiffness ${spec.stiffness}, damping ${spec.damping}, ${effectiveDuration}ms`}
        >
          <line
            x1="10"
            y1={svgData.baselineY}
            x2="230"
            y2={svgData.baselineY}
            className="text-border-strong"
            stroke="currentColor"
            strokeWidth="1"
          />
          <line
            x1="10"
            y1={svgData.targetY}
            x2="230"
            y2={svgData.targetY}
            className="text-muted-foreground/65"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="4 3"
          />
          <path
            d={svgData.areaPath}
            className={isSpatialReduced ? "text-muted-foreground/10" : "text-primary/15"}
            fill="currentColor"
          />
          <path
            d={svgData.linePath}
            className={isSpatialReduced ? "text-muted-foreground/60" : "text-primary"}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={isSpatialReduced ? "4 3" : undefined}
          />
        </svg>
      </div>

      {/* Physics readout + trigger */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
        <dl className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] tabular-nums text-muted-foreground">
          <div>
            <dt className="inline">k:</dt>{" "}
            <dd className="inline font-semibold text-foreground">{spec.stiffness}</dd>
          </div>
          <div>
            <dt className="inline">ζ:</dt>{" "}
            <dd className="inline font-semibold text-foreground">{spec.damping.toFixed(2)}</dd>
          </div>
          <div>
            <dt className="inline">t:</dt>{" "}
            <dd className="inline font-semibold text-foreground">
              {effectiveDuration}ms
              {slowMo && (
                <span className="ml-1 font-normal text-muted-foreground">(4×)</span>
              )}
            </dd>
          </div>
        </dl>
        <Button variant="secondary" size="xs" onClick={onToggle}>
          {active ? (
            <>
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset
            </>
          ) : (
            <>
              <Play className="h-3 w-3" aria-hidden="true" />
              Play
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

export function MotionPlayground() {
  const { motionScheme, setMotionScheme } = useDocsContext();
  const { toast } = useToast();

  const [slowMo, setSlowMo] = useState(false);
  const [reducedMotionPreview, setReducedMotionPreview] = useState(false);
  const [osReducedMotion, setOsReducedMotion] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  const [activeTracks, setActiveTracks] = useState<Record<MotionSpringName, boolean>>({
    fastSpatial: false,
    defaultSpatial: false,
    slowSpatial: false,
    fastEffects: false,
    defaultEffects: false,
    slowEffects: false,
  });

  // Sandbox interactive states
  const [switchEnabled, setSwitchEnabled] = useState(true);
  const [checkboxChecked, setCheckboxChecked] = useState(true);
  const [checkboxCardChecked, setCheckboxCardChecked] = useState(false);
  const [progressValue, setProgressValue] = useState(64);
  const [cardTaps, setCardTaps] = useState(0);
  const [selectedPreset, setSelectedPreset] = useState("expressive");
  const [menuAutoClose, setMenuAutoClose] = useState(true);
  const [revealRun, setRevealRun] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (event: MediaQueryListEvent) => setOsReducedMotion(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const effectiveReduced = osReducedMotion || reducedMotionPreview;

  // Sync Slow-Mo and Reduced Motion preview overrides onto <html> so portaled Radix overlays & Toaster inherit them
  useEffect(() => {
    const root = document.documentElement;
    const overrides = computeSpringCssOverrides(motionScheme, slowMo, effectiveReduced);

    for (const name of ALL_SPRINGS) {
      const prefix = motionSchemes[motionScheme][name].cssVarPrefix;
      root.style.removeProperty(`${prefix}-duration`);
      root.style.removeProperty(`${prefix}-ease`);
    }

    for (const [prop, value] of Object.entries(overrides)) {
      root.style.setProperty(prop, value);
    }

    if (reducedMotionPreview) {
      root.setAttribute("data-reduced-motion-preview", "true");
    } else {
      root.removeAttribute("data-reduced-motion-preview");
    }

    return () => {
      for (const name of ALL_SPRINGS) {
        const prefix = motionSchemes[motionScheme][name].cssVarPrefix;
        root.style.removeProperty(`${prefix}-duration`);
        root.style.removeProperty(`${prefix}-ease`);
      }
      root.removeAttribute("data-reduced-motion-preview");
    };
  }, [motionScheme, slowMo, effectiveReduced, reducedMotionPreview]);

  const wrapperStyle = useMemo(
    () =>
      computeSpringCssOverrides(
        motionScheme,
        slowMo,
        effectiveReduced
      ) as CSSProperties,
    [motionScheme, slowMo, effectiveReduced]
  );

  const activeSchemeSpecs = motionSchemes[motionScheme];
  const allTracksActive = ALL_SPRINGS.every((name) => activeTracks[name]);

  function handleToggleAllTracks() {
    const next = !allTracksActive;
    setActiveTracks({
      fastSpatial: next,
      defaultSpatial: next,
      slowSpatial: next,
      fastEffects: next,
      defaultEffects: next,
      slowEffects: next,
    });
  }

  function handleToggleTrack(name: MotionSpringName) {
    setActiveTracks((prev) => ({ ...prev, [name]: !prev[name] }));
  }

  const activeSchemeMeta =
    SCHEME_OPTIONS.find((option) => option.id === motionScheme) ?? SCHEME_OPTIONS[0];

  return (
    <div
      data-motion={motionScheme}
      data-reduced-motion-preview={reducedMotionPreview ? "true" : undefined}
      style={wrapperStyle}
      className="space-y-10"
    >
      {reducedMotionPreview && <style>{REDUCED_MOTION_PREVIEW_CSS}</style>}

      {/* Controls Bar */}
      <PreviewSurface className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Motion Playground Controls
              </span>
              {osReducedMotion && (
                <Badge variant="warning" dot>
                  OS prefers-reduced-motion: reduce
                </Badge>
              )}
              {slowMo && (
                <Badge variant="info" mono>
                  0.25× Slow-Mo (4× duration)
                </Badge>
              )}
              {reducedMotionPreview && !osReducedMotion && (
                <Badge variant="warning" mono>
                  Reduced Motion Preview
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">{activeSchemeMeta.summary}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Playground motion scheme"
              className="inline-flex items-center gap-0.5 rounded-full border border-border bg-surface-muted p-1"
            >
              {SCHEME_OPTIONS.map((option) => {
                const active = motionScheme === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setMotionScheme(option.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium niwa-btn-motion focus-visible:outline-2 focus-visible:outline-ring cursor-pointer ${
                      active
                        ? "bg-primary text-primary-foreground shadow-[var(--shadow-card)]"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {option.label}
                  </button>
                );
              })}
            </div>

            <Button
              variant={slowMo ? "primary" : "secondary"}
              size="sm"
              aria-pressed={slowMo}
              onClick={() => setSlowMo((prev) => !prev)}
            >
              <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
              0.25× Slow-Mo
            </Button>

            <Button
              variant={reducedMotionPreview ? "primary" : "secondary"}
              size="sm"
              aria-pressed={reducedMotionPreview}
              onClick={() => setReducedMotionPreview((prev) => !prev)}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Reduced Motion
            </Button>
          </div>
        </div>
      </PreviewSurface>

      {/* 2x3 Spring Matrix */}
      <DocSection
        title="2×3 Spring Matrix"
        description="Spatial springs move, scale, or rotate elements with scheme-tuned bounce; Effects springs animate opacity, color, and elevation with critically damped zero overshoot."
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            Compare <code className="font-mono text-foreground">Expressive</code> vs{" "}
            <code className="font-mono text-foreground">Standard</code> in real time—notice how the
            puck crosses the dashed target line on spatial springs before settling.
          </p>
          <Button variant="primary" size="sm" onClick={handleToggleAllTracks}>
            {allTracksActive ? (
              <>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset all
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Play all
              </>
            )}
          </Button>
        </div>

        <div className="space-y-6">
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Spatial Springs · Position, Scale & Rotation
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {SPATIAL_SPRINGS.map((name) => (
                <SpringMatrixCard
                  key={name}
                  spec={activeSchemeSpecs[name]}
                  active={activeTracks[name]}
                  slowMo={slowMo}
                  effectiveReduced={effectiveReduced}
                  onToggle={() => handleToggleTrack(name)}
                />
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Effects Springs · Opacity, Color & Elevation (ζ = 1.0)
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {EFFECTS_SPRINGS.map((name) => (
                <SpringMatrixCard
                  key={name}
                  spec={activeSchemeSpecs[name]}
                  active={activeTracks[name]}
                  slowMo={slowMo}
                  effectiveReduced={effectiveReduced}
                  onToggle={() => handleToggleTrack(name)}
                />
              ))}
            </div>
          </div>
        </div>
      </DocSection>

      {/* Live Component Sandbox */}
      <DocSection
        title="Live Component Sandbox"
        description="Real @niwa/ui controls, portaled Radix overlays, and staggered reveals—all driven by the active brand, color scheme, motion scheme, Slow-Mo, and Reduced Motion toggles."
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Core Tactile Controls */}
          <Card
            title="Core Tactile Controls"
            description="Press, toggle, and switch theme to feel fast-spatial micro-interactions."
            contentClassName="space-y-5"
          >
            <div className="space-y-3">
              <Switch
                checked={switchEnabled}
                onChange={(e) => setSwitchEnabled(e.target.checked)}
                label="Spring thumb stretch (.niwa-switch)"
                description="Press and hold to see the thumb stretch flush inside the track."
              />
              <Checkbox
                checked={checkboxChecked}
                onChange={(e) => setCheckboxChecked(e.target.checked)}
                label="Checkmark bloom (.niwa-checkbox)"
              />
              <Checkbox
                card
                checked={checkboxCardChecked}
                onChange={(e) => setCheckboxCardChecked(e.target.checked)}
                label="Card checkbox hit target"
                description="Unchecks with fast-effects to prevent negative scale inversion."
              />
            </div>

            <PreviewRow label="Buttons (.niwa-btn-motion)">
              <Button variant="primary" size="sm">
                Primary
              </Button>
              <Button variant="secondary" size="sm">
                Secondary
              </Button>
              <Button variant="soft" size="sm">
                Soft
              </Button>
              <Button variant="ghost" size="sm">
                Ghost
              </Button>
              <Button variant="danger" size="sm">
                Danger
              </Button>
            </PreviewRow>

            <PreviewRow label="ColorSchemeToggle (icon swap + view transition)">
              <ColorSchemeToggle variant="icon" />
              <ColorSchemeToggle variant="segmented" />
            </PreviewRow>
          </Card>

          {/* Interactive Card, Progress & Skeleton */}
          <div className="space-y-5">
            <Card
              interactive
              title="Interactive Card"
              description="Opt-in interactive={true} lifts along --spring-default-spatial-* on hover."
              actions={
                <Badge variant="primary" mono>
                  {cardTaps} {cardTaps === 1 ? "tap" : "taps"}
                </Badge>
              }
              contentClassName="space-y-4"
            >
              <p className="text-xs leading-relaxed text-muted-foreground">
                Hover this card to preview elevation and subtle vertical lift, or click below to
                test button spring feedback inside an elevated surface.
              </p>
              <Button
                variant="soft"
                size="sm"
                onClick={() => setCardTaps((count) => count + 1)}
              >
                Tap interactive card
              </Button>
            </Card>

            <Card
              title="Progress & Skeleton"
              description="Progress uses --spring-slow-spatial-*; Skeleton uses .niwa-skeleton-sheen."
              contentClassName="space-y-5"
            >
              <div className="space-y-2.5">
                <div className="flex items-center gap-3">
                  <Progress
                    value={progressValue}
                    aria-label="Spring progress demo"
                    className="flex-1"
                  />
                  <span className="w-10 text-right font-mono text-xs font-semibold tabular-nums text-foreground">
                    {progressValue}%
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[15, 50, 85, 100].map((preset) => (
                    <Button
                      key={preset}
                      variant={progressValue === preset ? "primary" : "secondary"}
                      size="xs"
                      onClick={() => setProgressValue(preset)}
                    >
                      {preset}%
                    </Button>
                  ))}
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => setProgressValue((v) => Math.max(0, v - 10))}
                  >
                    −10%
                  </Button>
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => setProgressValue((v) => Math.min(100, v + 10))}
                  >
                    +10%
                  </Button>
                </div>
              </div>

              <div className="space-y-2 border-t border-border pt-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Skeleton (.niwa-skeleton-sheen)
                </p>
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-2/5" />
                    <Skeleton className="h-3 w-4/5" />
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* Radix Overlays & Toast */}
          <Card
            title="Radix Overlays & Toasts"
            description="Portaled to document.body—inheriting data-brand, data-motion, Slow-Mo, and Reduced Motion from <html>."
            contentClassName="space-y-5"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <Dialog>
                <DialogTrigger asChild>
                  <PrimitiveButton variant="default" size="sm">
                    Open Dialog
                  </PrimitiveButton>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Spring-animated Dialog</DialogTitle>
                    <DialogDescription>
                      Enters with <code className="font-mono">--spring-slow-spatial-*</code> and
                      exits cleanly with <code className="font-mono">--spring-fast-effects-*</code>.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="rounded-[var(--radius-lg)] border border-border bg-surface-muted p-3.5 text-xs text-muted-foreground">
                    Active scheme: <strong className="text-foreground">{motionScheme}</strong>
                    {slowMo ? " · 0.25× Slow-Mo" : ""}
                    {effectiveReduced ? " · Reduced Motion" : ""}
                  </div>
                  <DialogFooter>
                    <DialogClose asChild>
                      <PrimitiveButton variant="outline" size="sm">
                        Close
                      </PrimitiveButton>
                    </DialogClose>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <PrimitiveButton variant="outline" size="sm">
                    Dropdown Menu
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </PrimitiveButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuLabel>Motion Scheme</DropdownMenuLabel>
                  <DropdownMenuItem onSelect={() => setMotionScheme("expressive")}>
                    Expressive
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setMotionScheme("standard")}>
                    Standard
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuCheckboxItem
                    checked={menuAutoClose}
                    onCheckedChange={(checked) => setMenuAutoClose(checked === true)}
                  >
                    Snap popover direction
                  </DropdownMenuCheckboxItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Button
                variant="soft"
                size="sm"
                onClick={() =>
                  toast({
                    title: `${motionScheme === "expressive" ? "Expressive" : "Standard"} toast`,
                    description: effectiveReduced
                      ? "Reduced motion active — collapsed to a clean opacity fade."
                      : slowMo
                        ? "Playing at 0.25× slow-mo using --spring-default-spatial-*."
                        : "Entered with --spring-default-spatial-*; swipe right to dismiss.",
                  })
                }
              >
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                Trigger Toast
              </Button>
            </div>

            <div className="space-y-1.5 max-w-xs">
              <label
                htmlFor="motion-sandbox-select"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
              >
                Select (.niwa-popover-content + .niwa-select-chevron)
              </label>
              <Select value={selectedPreset} onValueChange={setSelectedPreset}>
                <SelectTrigger id="motion-sandbox-select">
                  <SelectValue placeholder="Choose a preset" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="expressive">Expressive (ζ = 0.70–0.82)</SelectItem>
                  <SelectItem value="standard">Standard (ζ = 0.90)</SelectItem>
                  <SelectItem value="effects">Effects (ζ = 1.00)</SelectItem>
                  <SelectItem value="reduced">Reduced Motion (ease-out fade)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </Card>

          {/* Staggered .niwa-reveal cards */}
          <Card
            title="Staggered Reveal (.niwa-reveal)"
            description="40ms stagger per item via --stagger-index; collapses to simultaneous fade under Reduced Motion."
            actions={
              <Button
                variant="secondary"
                size="xs"
                onClick={() => setRevealRun((run) => run + 1)}
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Replay entrance
              </Button>
            }
            contentClassName="grid grid-cols-1 gap-3 sm:grid-cols-2"
          >
            {REVEAL_ITEMS.map((item, index) => (
              <div
                key={`${revealRun}-${item.title}`}
                style={{ "--stagger-index": index } as CSSProperties}
                className="niwa-reveal rounded-[var(--radius-lg)] border border-border bg-surface-muted p-3.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">{item.title}</span>
                  <code className="font-mono text-[10px] text-primary">
                    {effectiveReduced ? "0ms" : item.delay}
                  </code>
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  {item.detail}
                </p>
              </div>
            ))}
          </Card>
        </div>
      </DocSection>

      {/* Legacy Compatibility */}
      <DocSection
        title="Legacy Compatibility Tokens"
        description="Preserved unchanged on :root for backwards compatibility with existing transitions."
      >
        <PreviewSurface>
          <div className="divide-y divide-border">
            {motionTokens.map((motion) => (
              <div
                key={motion.cssVar}
                className="flex flex-wrap items-baseline justify-between gap-2 py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <span className="text-sm font-semibold text-foreground">{motion.name}</span>{" "}
                  <code className="font-mono text-[11px] text-primary">{motion.cssVar}</code>
                  <p className="mt-0.5 text-xs text-muted-foreground">{motion.usage}</p>
                </div>
                <code className="font-mono text-[11px] text-muted-foreground">{motion.value}</code>
              </div>
            ))}
          </div>
        </PreviewSurface>
      </DocSection>
    </div>
  );
}
