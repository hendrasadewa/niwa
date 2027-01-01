import {
  createWebAuthnChallenge,
  WEBAUTHN_CHALLENGE_TTL_SECONDS,
  type PasskeyRepository,
} from "../../domain/passkeys/index.ts";
import type {
  ClockPort,
  IdGeneratorPort,
  WebAuthnProviderPort,
} from "../../domain/shared/index.ts";

export interface StartPasskeyLoginDeps {
  readonly passkeyRepo: PasskeyRepository;
  readonly webauthn: WebAuthnProviderPort;
  readonly ids: IdGeneratorPort;
  readonly clock: ClockPort;
}

export async function executeStartPasskeyLogin(
  deps: StartPasskeyLoginDeps
): Promise<{ challengeId: string; options: Record<string, unknown> }> {
  // Rely on discoverable credentials (resident keys) and omit allowCredentials
  // so unauthenticated callers cannot enumerate registered email addresses.
  const { challenge, options } =
    await deps.webauthn.generateAuthenticationOptions();

  const now = deps.clock.nowSeconds();
  const challengeId = deps.ids.nextId();
  await deps.passkeyRepo.createChallenge(
    createWebAuthnChallenge({
      id: challengeId,
      userId: null,
      challenge,
      purpose: "authenticate",
      expiresAt: now + WEBAUTHN_CHALLENGE_TTL_SECONDS,
      createdAt: now,
    })
  );

  return { challengeId, options };
}
