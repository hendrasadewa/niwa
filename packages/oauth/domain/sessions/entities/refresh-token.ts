import { isExpiredAt } from "../../shared/index.ts";

export interface RefreshToken {
  readonly id: string;
  readonly userId: string;
  readonly familyId: string;
  readonly tokenHash: string;
  readonly expiresAt: number;
  readonly revokedAt: number | null;
  readonly replacedById: string | null;
  readonly userAgent: string | null;
  readonly createdAt: number;
}

export function createRefreshToken(input: {
  readonly id: string;
  readonly userId: string;
  readonly familyId: string;
  readonly tokenHash: string;
  readonly expiresAt: number;
  readonly revokedAt?: number | null;
  readonly replacedById?: string | null;
  readonly userAgent?: string | null;
  readonly createdAt: number;
}): RefreshToken {
  return Object.freeze({
    id: input.id,
    userId: input.userId,
    familyId: input.familyId,
    tokenHash: input.tokenHash,
    expiresAt: input.expiresAt,
    revokedAt: input.revokedAt ?? null,
    replacedById: input.replacedById ?? null,
    userAgent: input.userAgent ? input.userAgent.slice(0, 255) : null,
    createdAt: input.createdAt,
  });
}

export function isRefreshTokenReused(token: RefreshToken): boolean {
  return token.revokedAt !== null;
}

export function isRefreshTokenExpired(
  token: RefreshToken,
  now: number
): boolean {
  return isExpiredAt(token.expiresAt, now);
}

export function createRotatedRefreshToken(
  previous: RefreshToken,
  input: {
    readonly id: string;
    readonly tokenHash: string;
    readonly expiresAt: number;
    readonly userAgent?: string | null;
    readonly now: number;
  }
): RefreshToken {
  const effectiveAgent = input.userAgent ?? previous.userAgent;
  return createRefreshToken({
    id: input.id,
    userId: previous.userId,
    familyId: previous.familyId,
    tokenHash: input.tokenHash,
    expiresAt: input.expiresAt,
    revokedAt: null,
    replacedById: null,
    userAgent: effectiveAgent,
    createdAt: input.now,
  });
}
