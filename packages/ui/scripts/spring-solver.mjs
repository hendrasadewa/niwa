/**
 * Pure ESM closed-form damped harmonic oscillator solver (mass = 1).
 * Zero external dependencies. Compiles physics specs into CSS `linear()` curves
 * and envelope/velocity-aware settling durations.
 */

export const SETTLING_EPSILON = 0.001;
export const MAX_DURATION_MS = 10000;
export const DEFAULT_SPRING_SAMPLES = 41;

function assertFinitePositive(value, name) {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new RangeError(
      `${name} must be a finite positive number, received ${String(value)}`
    );
  }
}

/**
 * Evaluates closed-form displacement response y(t) and normalized velocity dy/dt / w0
 * for a unit step (0 -> 1) with mass = 1.
 */
export function evaluateSpringState(tSec, stiffness, dampingRatio) {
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

  // Overdamped (dampingRatio > 1)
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

/**
 * Evaluates spring position y(t) at time `tSec` (seconds) for `mass = 1`.
 */
export function evaluateSpring(tSec, stiffness, dampingRatio) {
  return evaluateSpringState(tSec, stiffness, dampingRatio).value;
}

/**
 * Computes the settling duration in milliseconds using an envelope- and velocity-aware
 * condition so underdamped springs do not terminate prematurely at a y = 1 crossing.
 */
export function computeSettlingDurationMs(stiffness, dampingRatio) {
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

function formatCssNumber(value) {
  const rounded = Math.round(value * 10000) / 10000;
  return Object.is(rounded, -0) ? "0" : String(rounded);
}

/**
 * Solves a damped spring (`mass = 1`) and compiles a CSS `linear(...)` easing string.
 */
export function solveSpring({
  stiffness,
  damping,
  samples = DEFAULT_SPRING_SAMPLES,
}) {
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
  const points = [];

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
