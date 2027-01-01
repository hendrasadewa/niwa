import { isExpiredAt } from "../../shared/index.ts";

export interface IdpSession {
  readonly id: string;
  readonly userId: string;
  readonly sessionHash: string;
  readonly amr: readonly string[];
  readonly ipAddress: string | null;
  readonly userAgent: string | null;
  readonly lastSeenAt: number;
  readonly expiresAt: number;
  readonly revokedAt: number | null;
  readonly createdAt: number;
}

export function createIdpSession(input: {
  readonly id: string;
  readonly userId: string;
  readonly sessionHash: string;
  readonly amr?: readonly string[];
  readonly ipAddress?: string | null;
  readonly userAgent?: string | null;
  readonly lastSeenAt?: number;
  readonly expiresAt: number;
  readonly revokedAt?: number | null;
  readonly createdAt: number;
}): IdpSession {
  const amr = input.amr && input.amr.length > 0 ? [...input.amr] : ["pwd"];
  return Object.freeze({
    id: input.id,
    userId: input.userId,
    sessionHash: input.sessionHash,
    amr: Object.freeze(amr),
    ipAddress: input.ipAddress ? input.ipAddress.slice(0, 64) : null,
    userAgent: input.userAgent ? input.userAgent.slice(0, 255) : null,
    lastSeenAt: input.lastSeenAt ?? input.createdAt,
    expiresAt: input.expiresAt,
    revokedAt: input.revokedAt ?? null,
    createdAt: input.createdAt,
  });
}

export function isIdpSessionActive(session: IdpSession, now: number): boolean {
  return session.revokedAt === null && !isExpiredAt(session.expiresAt, now);
}
