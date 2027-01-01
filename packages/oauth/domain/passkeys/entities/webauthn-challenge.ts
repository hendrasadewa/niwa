import { isExpiredAt } from "../../shared/index.ts";
import { PasskeyDomainError } from "../errors.ts";

export type WebAuthnPurpose = "register" | "authenticate";

export const WEBAUTHN_CHALLENGE_TTL_SECONDS = 5 * 60;

export interface WebAuthnChallenge {
  readonly id: string;
  readonly userId: string | null;
  readonly challenge: string;
  readonly purpose: WebAuthnPurpose;
  readonly expiresAt: number;
  readonly consumedAt: number | null;
  readonly createdAt: number;
}

export function createWebAuthnChallenge(input: {
  readonly id: string;
  readonly userId: string | null;
  readonly challenge: string;
  readonly purpose: WebAuthnPurpose;
  readonly expiresAt: number;
  readonly consumedAt?: number | null;
  readonly createdAt: number;
}): WebAuthnChallenge {
  return Object.freeze({
    id: input.id,
    userId: input.userId,
    challenge: input.challenge,
    purpose: input.purpose,
    expiresAt: input.expiresAt,
    consumedAt: input.consumedAt ?? null,
    createdAt: input.createdAt,
  });
}

export function assertWebAuthnChallengeUsable(
  challenge: WebAuthnChallenge | null | undefined,
  input: {
    readonly expectedPurpose: WebAuthnPurpose;
    readonly expectedUserId?: string;
    readonly now: number;
  }
): WebAuthnChallenge {
  if (
    !challenge ||
    challenge.purpose !== input.expectedPurpose ||
    (input.expectedUserId !== undefined &&
      challenge.userId !== input.expectedUserId) ||
    challenge.consumedAt !== null ||
    isExpiredAt(challenge.expiresAt, input.now)
  ) {
    throw new PasskeyDomainError(
      "PASSKEY_CHALLENGE_INVALID",
      "Passkey challenge is invalid or has expired. Please try again."
    );
  }
  return challenge;
}
