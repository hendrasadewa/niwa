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

export interface StartPasskeyRegistrationCommand {
  readonly userId: string;
  readonly userEmail: string;
  readonly userDisplayName: string;
}

export interface StartPasskeyRegistrationDeps {
  readonly passkeyRepo: PasskeyRepository;
  readonly webauthn: WebAuthnProviderPort;
  readonly ids: IdGeneratorPort;
  readonly clock: ClockPort;
}

export async function executeStartPasskeyRegistration(
  command: StartPasskeyRegistrationCommand,
  deps: StartPasskeyRegistrationDeps
): Promise<{ challengeId: string; options: Record<string, unknown> }> {
  const existing = await deps.passkeyRepo.listCredentialsByUser(command.userId);
  const { challenge, options } = await deps.webauthn.generateRegistrationOptions(
    {
      userId: command.userId,
      userEmail: command.userEmail,
      userDisplayName: command.userDisplayName,
      excludeCredentials: existing.map((c) => ({
        id: c.id,
        transports: c.transports,
      })),
    }
  );

  const now = deps.clock.nowSeconds();
  const challengeId = deps.ids.nextId();
  await deps.passkeyRepo.createChallenge(
    createWebAuthnChallenge({
      id: challengeId,
      userId: command.userId,
      challenge,
      purpose: "register",
      expiresAt: now + WEBAUTHN_CHALLENGE_TTL_SECONDS,
      createdAt: now,
    })
  );

  return { challengeId, options };
}
