import { CommonErrors } from "@niwa/api-core/errors";
import type { Context } from "hono";
import type { AppEnv } from "../types/env";

/**
 * Safely reads a required path parameter (including params inherited from a parent
 * `.route("/:param", ...)` mount) without relying on non-null `!` assertions.
 */
export function requireParam(c: Context<AppEnv>, name: string): string {
  const value = c.req.param(name);
  if (!value) {
    throw CommonErrors.badRequest(`Missing route parameter: ${name}`);
  }
  return value;
}
