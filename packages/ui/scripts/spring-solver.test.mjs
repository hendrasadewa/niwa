import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  DEFAULT_SPRING_SAMPLES,
  SETTLING_EPSILON,
  computeSettlingDurationMs,
  evaluateSpring,
  evaluateSpringState,
  solveSpring,
} from "./spring-solver.mjs";
import {
  computeSettlingDurationMs as tsComputeSettlingDurationMs,
  evaluateSpring as tsEvaluateSpring,
  sampleSpringCurve as tsSampleSpringCurve,
  solveSpring as tsSolveSpring,
} from "../src/tokens/spring-math.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const tokensJsonPath = resolve(__dirname, "../src/tokens/tokens.json");
const tokens = JSON.parse(readFileSync(tokensJsonPath, "utf8"));

const SPRING_NAMES = [
  "fastSpatial",
  "defaultSpatial",
  "slowSpatial",
  "fastEffects",
  "defaultEffects",
  "slowEffects",
];

function parseLinearValues(linearCss) {
  assert.match(linearCss, /^linear\(.+\)$/);
  const inner = linearCss.slice("linear(".length, -1);
  const parts = inner.split(",").map((part) => part.trim());
  assert.equal(parts[0], "0", "linear() must start cleanly at 0");
  assert.equal(parts[parts.length - 1], "1", "linear() must end cleanly at 1");
  for (const part of parts) {
    assert.match(
      part,
      /^-?\d+(?:\.\d{1,4})?$/,
      `CSS number "${part}" must be rounded to <= 4 decimals`
    );
  }
  return parts.map(Number);
}

test("solveSpring is deterministic and emits 32-48 samples starting at 0 and ending at 1", () => {
  const first = solveSpring({ stiffness: 380, damping: 0.8 });
  const second = solveSpring({ stiffness: 380, damping: 0.8 });

  assert.deepEqual(first, second);
  assert.ok(
    DEFAULT_SPRING_SAMPLES >= 32 && DEFAULT_SPRING_SAMPLES <= 48,
    `Expected default samples in [32, 48], got ${DEFAULT_SPRING_SAMPLES}`
  );
  assert.equal(first.points.length, DEFAULT_SPRING_SAMPLES);
  assert.equal(first.points[0].tMs, 0);
  assert.equal(first.points[0].value, 0);
  assert.equal(first.points[first.points.length - 1].tMs, first.durationMs);
  assert.equal(first.points[first.points.length - 1].value, 1);

  const values = parseLinearValues(first.linearCss);
  assert.equal(values.length, DEFAULT_SPRING_SAMPLES);
});

test("all 6 expressive and 6 standard specs in tokens.json compile cleanly", () => {
  for (const schemeName of ["expressive", "standard"]) {
    const scheme = tokens.scales.motionSchemes[schemeName];
    assert.ok(scheme, `Missing scheme ${schemeName} in tokens.json`);
    for (const springName of SPRING_NAMES) {
      const spec = scheme[springName];
      assert.ok(spec, `Missing ${schemeName}.${springName}`);
      const result = solveSpring({
        stiffness: spec.stiffness,
        damping: spec.damping,
      });
      assert.equal(Number.isInteger(result.durationMs), true);
      assert.ok(result.durationMs > 0);
      const parsed = parseLinearValues(result.linearCss);
      assert.equal(parsed.length, DEFAULT_SPRING_SAMPLES);
    }
  }
});

test("underdamped spatial springs overshoot and do not terminate at the first y=1 crossing", () => {
  const expressive = tokens.scales.motionSchemes.expressive;
  const standard = tokens.scales.motionSchemes.standard;

  for (const spatialName of ["fastSpatial", "defaultSpatial", "slowSpatial"]) {
    const expSpec = expressive[spatialName];
    const stdSpec = standard[spatialName];

    const expSolved = solveSpring({
      stiffness: expSpec.stiffness,
      damping: expSpec.damping,
    });
    const stdSolved = solveSpring({
      stiffness: stdSpec.stiffness,
      damping: stdSpec.damping,
    });

    const expMax = Math.max(...expSolved.points.map((p) => p.value));
    const stdMax = Math.max(...stdSolved.points.map((p) => p.value));

    assert.ok(
      expMax > 1,
      `expressive.${spatialName} should overshoot > 1 (got ${expMax})`
    );
    assert.ok(
      stdMax > 1,
      `standard.${spatialName} should overshoot > 1 (got ${stdMax})`
    );
    assert.ok(
      expMax > stdMax,
      `expressive.${spatialName} overshoot (${expMax}) should exceed standard (${stdMax})`
    );

    // Find first millisecond crossing y >= 1
    let firstCrossingMs = null;
    for (let ms = 1; ms <= expSolved.durationMs; ms++) {
      if (evaluateSpring(ms / 1000, expSpec.stiffness, expSpec.damping) >= 1) {
        firstCrossingMs = ms;
        break;
      }
    }
    assert.ok(
      firstCrossingMs !== null && expSolved.durationMs > firstCrossingMs + 20,
      `expressive.${spatialName} settled at ${expSolved.durationMs}ms vs first crossing ${firstCrossingMs}ms`
    );

    // Verify settled displacement and normalized velocity at durationMs
    const settledState = evaluateSpringState(
      expSolved.durationMs / 1000,
      expSpec.stiffness,
      expSpec.damping
    );
    assert.ok(Math.abs(1 - settledState.value) <= SETTLING_EPSILON);
    assert.ok(Math.abs(settledState.normalizedVelocity) <= SETTLING_EPSILON);
  }
});

test("critically damped effects springs (damping = 1.0) are monotonic in [0, 1] with zero overshoot", () => {
  const effects = tokens.scales.motionSchemes.expressive;
  const durations = [];

  for (const effectName of ["fastEffects", "defaultEffects", "slowEffects"]) {
    const spec = effects[effectName];
    assert.equal(spec.damping, 1);
    const solved = solveSpring({
      stiffness: spec.stiffness,
      damping: spec.damping,
    });
    durations.push(solved.durationMs);

    for (let i = 1; i < solved.points.length; i++) {
      const prev = solved.points[i - 1].value;
      const curr = solved.points[i].value;
      assert.ok(
        curr >= prev - 1e-12,
        `${effectName} must be monotonically non-decreasing (${prev} -> ${curr})`
      );
      assert.ok(curr >= 0 && curr <= 1, `${effectName} must stay in [0, 1]`);
    }
  }

  assert.ok(
    durations[0] < durations[1] && durations[1] < durations[2],
    `Expected fastEffects < defaultEffects < slowEffects durations, got ${durations.join(", ")}`
  );
});

test("overdamped springs (damping > 1) are monotonic in [0, 1] and settle slower than critically damped", () => {
  const critical = solveSpring({ stiffness: 400, damping: 1.0 });
  const overdamped = solveSpring({ stiffness: 400, damping: 1.8 });

  assert.ok(overdamped.durationMs > critical.durationMs);
  for (let i = 1; i < overdamped.points.length; i++) {
    const prev = overdamped.points[i - 1].value;
    const curr = overdamped.points[i].value;
    assert.ok(curr >= prev - 1e-12);
    assert.ok(curr >= 0 && curr <= 1);
  }
});

test("invalid inputs throw RangeError", () => {
  assert.throws(() => solveSpring({ stiffness: 0, damping: 0.8 }), RangeError);
  assert.throws(() => solveSpring({ stiffness: -100, damping: 0.8 }), RangeError);
  assert.throws(() => solveSpring({ stiffness: 300, damping: 0 }), RangeError);
  assert.throws(() => solveSpring({ stiffness: 300, damping: -0.5 }), RangeError);
  assert.throws(() => solveSpring({ stiffness: Number.NaN, damping: 1 }), RangeError);
  assert.throws(
    () => solveSpring({ stiffness: 300, damping: 1, samples: 1 }),
    RangeError
  );
  assert.throws(
    () => solveSpring({ stiffness: 300, damping: 1, samples: 12.5 }),
    RangeError
  );
  assert.throws(() => evaluateSpring(-0.01, 300, 0.8), RangeError);
  assert.throws(() => computeSettlingDurationMs(Infinity, 1), RangeError);
});

test("TypeScript spring-math.ts matches spring-solver.mjs with zero drift across all specs", () => {
  const testCases = [
    ...Object.values(tokens.scales.motionSchemes.expressive).map((s) => ({
      stiffness: s.stiffness,
      damping: s.damping,
    })),
    ...Object.values(tokens.scales.motionSchemes.standard).map((s) => ({
      stiffness: s.stiffness,
      damping: s.damping,
    })),
    { stiffness: 500, damping: 1.5 },
  ];

  for (const { stiffness, damping } of testCases) {
    const mjsSolved = solveSpring({ stiffness, damping });
    const tsSolved = tsSolveSpring({ stiffness, damping });

    assert.equal(tsSolved.durationMs, mjsSolved.durationMs);
    assert.equal(
      tsComputeSettlingDurationMs(stiffness, damping),
      mjsSolved.durationMs
    );
    assert.equal(tsSolved.linearCss, mjsSolved.linearCss);
    assert.deepEqual(tsSolved.points, mjsSolved.points);
    assert.deepEqual(tsSampleSpringCurve(stiffness, damping), mjsSolved.points);
    assert.equal(
      tsEvaluateSpring(0.05, stiffness, damping),
      evaluateSpring(0.05, stiffness, damping)
    );
  }
});
