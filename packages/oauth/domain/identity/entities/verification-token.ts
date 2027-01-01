import { isExpiredAt } from "../../shared/index.ts";
import { IdentityDomainError } from "../errors.ts";

export type VerificationPurpose = "email_verify" | "password_reset";

export const EMAIL_VERIFY_TOKEN_TTL_SECONDS = 24 * 60 * 60;
export const PASSWORD_RESET_TOKEN_TTL_SECONDS = 60 * 60;
export const VERIFICATION_RESEND_COOLDOWN_SECONDS = 60;

export interface VerificationToken {
  readonly id: string;
  readonly userId: string;
  readonly purpose: VerificationPurpose;
  readonly tokenHash: string;
  readonly expiresAt: number;
  readonly consumedAt: number | null;
  readonly createdAt: number;
}

export function createVerificationToken(input: {
  readonly id: string;
  readonly userId: string;
  readonly purpose: VerificationPurpose;
  readonly tokenHash: string;
  readonly expiresAt: number;
  readonly consumedAt?: number | null;
  readonly createdAt: number;
}): VerificationToken {
  return Object.freeze({
    id: input.id,
    userId: input.userId,
    purpose: input.purpose,
    tokenHash: input.tokenHash,
    expiresAt: input.expiresAt,
    consumedAt: input.consumedAt ?? null,
    createdAt: input.createdAt,
  });
}

export function assertVerificationTokenUsable(
  token: VerificationToken | null | undefined,
  expectedPurpose: VerificationPurpose,
  now: number,
  message: string
): VerificationToken {
  if (
    !token ||
    token.purpose !== expectedPurpose ||
    token.consumedAt !== null ||
    isExpiredAt(token.expiresAt, now)
  ) {
    throw new IdentityDomainError("VERIFICATION_TOKEN_INVALID", message);
  }
  return token;
}

export function consumeVerificationToken(
  token: VerificationToken,
  now: number
): VerificationToken {
  return Object.freeze({
    ...token,
    consumedAt: now,
  });
}

export function getResendCooldownRemaining(
  latestCreatedAt: number | null | undefined,
  now: number,
  cooldownSeconds = VERIFICATION_RESEND_COOLDOWN_SECONDS
): number {
  if (latestCreatedAt === null || latestCreatedAt === undefined) {
    return 0;
  }
  const elapsed = now - latestCreatedAt;
  return elapsed < cooldownSeconds ? cooldownSeconds - elapsed : 0;
}
