/**
 * Pure TypeScript damped harmonic oscillator math (`mass = 1`).
 * Mirrors `scripts/spring-solver.mjs` with identical closed-form equations
 * and settling logic so runtime metadata and SVG curve plots never drift from
 * compiled CSS `linear()` tokens.
 */

export const SETTLING_EPSILON = 0.001;
export const MAX_DURATION_MS = 10000;
export const DEFAULT_SPRING_SAMPLES = 41;

export interface SpringSamplePoint {
  readonly tMs: number;
  readonly value: number;
}

export interface SpringSolveResult {
  readonly durationMs: number;
  readonly linearCss: string;
  readonly points: readonly SpringSamplePoint[];
}

function assertFinitePositive(value: number, name: string): void {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new RangeError(
      `${name} must be a finite positive number, received ${String(value)}`
    );
  }
}

export function evaluateSpringState(
  tSec: number,
  stiffness: number,
  dampingRatio: number
): { readonly value: number; readonly normalizedVelocity: number } {
  if (typeof tSec !== "number" || !Number.isFinite(tSec) || tSec < 0) {
    throw new RangeError(
      `tSec must be a finite non-negative number, received ${String(tSec)}`
    );
  }
  assertFinitePositive(stiffness, "stiffness");
  assertFinitePositive(dampingRatio, "dampingRatio");

  if (tSec === 0) {
    return { value: 0, normalizedVelocity: 0 };
  }

  const w0 = Math.sqrt(stiffness);

  if (dampingRatio < 1) {
    const sqrtOneMinusZetaSq = Math.sqrt(1 - dampingRatio * dampingRatio);
    const wd = w0 * sqrtOneMinusZetaSq;
    const decay = Math.exp(-dampingRatio * w0 * tSec);
    const cosTerm = Math.cos(wd * tSec);
    const sinTerm = Math.sin(wd * tSec);
    const displacement =
      decay * (cosTerm + (dampingRatio / sqrtOneMinusZetaSq) * sinTerm);
    const normalizedVelocity = (decay / sqrtOneMinusZetaSq) * sinTerm;
    return {
      value: 1 - displacement,
      normalizedVelocity,
    };
  }

  if (dampingRatio === 1) {
    const u = w0 * tSec;
    const decay = Math.exp(-u);
    const displacement = decay * (1 + u);
    const normalizedVelocity = u * decay;
    return {
      value: 1 - displacement,
      normalizedVelocity,
    };
  }

  const sqrtZetaSqMinusOne = Math.sqrt(dampingRatio * dampingRatio - 1);
  const r1 = -w0 * (dampingRatio - sqrtZetaSqMinusOne);
  const r2 = -w0 * (dampingRatio + sqrtZetaSqMinusOne);
  const c1 = (dampingRatio + sqrtZetaSqMinusOne) / (2 * sqrtZetaSqMinusOne);
  const c2 = (sqrtZetaSqMinusOne - dampingRatio) / (2 * sqrtZetaSqMinusOne);
  const e1 = Math.exp(r1 * tSec);
  const e2 = Math.exp(r2 * tSec);
  const displacement = c1 * e1 + c2 * e2;
  const normalizedVelocity = (e1 - e2) / (2 * sqrtZetaSqMinusOne);
  return {
    value: 1 - displacement,
    normalizedVelocity,
  };
}

export function evaluateSpring(
  tSec: number,
  stiffness: number,
  dampingRatio: number
): number {
  return evaluateSpringState(tSec, stiffness, dampingRatio).value;
}

export function computeSettlingDurationMs(
  stiffness: number,
  dampingRatio: number
): number {
  assertFinitePositive(stiffness, "stiffness");
  assertFinitePositive(dampingRatio, "dampingRatio");

  const w0 = Math.sqrt(stiffness);

  if (dampingRatio < 1) {
    const sqrtOneMinusZetaSq = Math.sqrt(1 - dampingRatio * dampingRatio);
    const analyticalBoundSec =
      Math.log(1 / (SETTLING_EPSILON * sqrtOneMinusZetaSq)) /
      (dampingRatio * w0);
    const upperBoundMs = Math.min(
      MAX_DURATION_MS,
      Math.max(1, Math.ceil(analyticalBoundSec * 1000))
    );

    for (let ms = upperBoundMs; ms >= 1; ms--) {
      const state = evaluateSpringState(ms / 1000, stiffness, dampingRatio);
      if (
        Math.abs(1 - state.value) > SETTLING_EPSILON ||
        Math.abs(state.normalizedVelocity) > SETTLING_EPSILON
      ) {
        return Math.min(MAX_DURATION_MS, ms + 1);
      }
    }
    return 1;
  }

  let peakVelTimeSec = 1 / w0;
  if (dampingRatio > 1) {
    const sqrtZetaSqMinusOne = Math.sqrt(dampingRatio * dampingRatio - 1);
    const r1 = -w0 * (dampingRatio - sqrtZetaSqMinusOne);
    const r2 = -w0 * (dampingRatio + sqrtZetaSqMinusOne);
    peakVelTimeSec = Math.log(r2 / r1) / (r1 - r2);
  }

  for (let ms = 1; ms <= MAX_DURATION_MS; ms++) {
    const tSec = ms / 1000;
    if (tSec < peakVelTimeSec) continue;
    const state = evaluateSpringState(tSec, stiffness, dampingRatio);
    if (
      Math.abs(1 - state.value) <= SETTLING_EPSILON &&
      Math.abs(state.normalizedVelocity) <= SETTLING_EPSILON
    ) {
      return ms;
    }
  }

  return MAX_DURATION_MS;
}

function formatCssNumber(value: number): string {
  const rounded = Math.round(value * 10000) / 10000;
  return Object.is(rounded, -0) ? "0" : String(rounded);
}

export function sampleSpringCurve(
  stiffness: number,
  damping: number,
  samples: number = DEFAULT_SPRING_SAMPLES
): readonly SpringSamplePoint[] {
  assertFinitePositive(stiffness, "stiffness");
  assertFinitePositive(damping, "damping");

  if (
    typeof samples !== "number" ||
    !Number.isInteger(samples) ||
    samples < 2
  ) {
    throw new RangeError(
      `samples must be an integer >= 2, received ${String(samples)}`
    );
  }

  const durationMs = computeSettlingDurationMs(stiffness, damping);
  const points: SpringSamplePoint[] = [];

  for (let i = 0; i < samples; i++) {
    const ratio = i / (samples - 1);
    const tMs = ratio * durationMs;
    const value =
      i === 0
        ? 0
        : i === samples - 1
          ? 1
          : evaluateSpring(tMs / 1000, stiffness, damping);
    points.push({ tMs, value });
  }

  return points;
}

export function solveSpring(options: {
  readonly stiffness: number;
  readonly damping: number;
  readonly samples?: number;
}): SpringSolveResult {
  const { stiffness, damping, samples = DEFAULT_SPRING_SAMPLES } = options;
  const points = sampleSpringCurve(stiffness, damping, samples);
  const durationMs = points[points.length - 1]?.tMs ?? 1;
  const formatted = points.map((pt, idx) => {
    if (idx === 0) return "0";
    if (idx === points.length - 1) return "1";
    return formatCssNumber(pt.value);
  });

  return {
    durationMs,
    linearCss: `linear(${formatted.join(", ")})`,
    points,
  };
}
