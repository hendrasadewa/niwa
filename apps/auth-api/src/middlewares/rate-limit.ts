import { createMiddleware } from "hono/factory";
import { AppError } from "@niwa/api-core/errors";
import type { AppEnv } from "../types/env";

type FallbackBucket = {
  count: number;
  resetAt: number;
};

// Per-isolate fallback window used in local dev or when the Cloudflare
// `AUTH_RATE_LIMITER` binding is not yet configured.
const fallbackBuckets = new Map<string, FallbackBucket>();

function checkFallbackRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const now = Date.now();
  const existing = fallbackBuckets.get(key);

  if (!existing || existing.resetAt <= now) {
    // Bound map size to prevent memory growth under high-cardinality IP churn
    if (fallbackBuckets.size > 5_000) {
      fallbackBuckets.clear();
    }
    fallbackBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  existing.count += 1;
  return existing.count <= maxRequests;
}

/**
 * Rate limiting middleware for sensitive authentication and recovery endpoints.
 * Uses Cloudflare Workers Rate Limiting API (`AUTH_RATE_LIMITER`) when bound,
 * with a per-isolate sliding-window fallback.
 */
export function createRateLimitMiddleware(options: {
  bucket: string;
  maxRequests?: number;
  windowMs?: number;
}) {
  const maxRequests = options.maxRequests ?? 20;
  const windowMs = options.windowMs ?? 60_000;

  return createMiddleware<AppEnv>(async (c, next) => {
    const ip =
      c.req.header("CF-Connecting-IP") ??
      c.req.header("X-Forwarded-For")?.split(",")[0]?.trim() ??
      "unknown";
    const key = `${options.bucket}:${ip}`;

    let allowed = true;
    if (c.env.AUTH_RATE_LIMITER) {
      const result = await c.env.AUTH_RATE_LIMITER.limit({ key });
      allowed = result.success;
    } else {
      allowed = checkFallbackRateLimit(key, maxRequests, windowMs);
    }

    if (!allowed) {
      throw new AppError({
        status: 429,
        error: "Too Many Requests",
        code: "RATE_LIMITED",
        message: "Too many requests. Please wait a moment and try again.",
      });
    }

    await next();
  });
}
