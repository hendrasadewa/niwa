import { AppError } from "@niwa/api-core/errors";

export const AuthErrors = {
  missingAuthHeader: () =>
    new AppError({
      status: 401,
      error: "Unauthorized",
      code: "AUTH_HEADER_MISSING",
      message: "Authorization header is required",
    }),
  missingBearerToken: () =>
    new AppError({
      status: 401,
      error: "Unauthorized",
      code: "AUTH_TOKEN_MISSING",
      message: "Bearer token is required",
    }),
  invalidOrExpiredJwt: () =>
    new AppError({
      status: 401,
      error: "Unauthorized",
      code: "AUTH_TOKEN_INVALID",
      message: "Invalid or expired authentication token",
    }),
  invalidTokenPayload: () =>
    new AppError({
      status: 401,
      error: "Unauthorized",
      code: "AUTH_TOKEN_PAYLOAD_INVALID",
      message: "Invalid token payload",
    }),
  forbiddenStoreAccess: () =>
    new AppError({
      status: 403,
      error: "Forbidden",
      code: "STORE_ACCESS_FORBIDDEN",
      message: "You do not own this store",
    }),
};
