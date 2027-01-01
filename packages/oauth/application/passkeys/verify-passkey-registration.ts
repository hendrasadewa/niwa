import {
  assertWebAuthnChallengeUsable,
  createPasskeyCredential,
  PasskeyDomainError,
  resolvePasskeyLabel,
  type PasskeyCredential,
  type PasskeyRepository,
} from "../../domain/passkeys/index.ts";
import type {
  ClockPort,
  WebAuthnProviderPort,
} from "../../domain/shared/index.ts";

export interface VerifyPasskeyRegistrationCommand {
  readonly userId: string;
  readonly challengeId: string;
  readonly name?: string;
  readonly response: Record<string, unknown>;
}

export interface VerifyPasskeyRegistrationDeps {
  readonly passkeyRepo: PasskeyRepository;
  readonly webauthn: WebAuthnProviderPort;
  readonly clock: ClockPort;
}

export async function executeVerifyPasskeyRegistration(
  command: VerifyPasskeyRegistrationCommand,
  deps: VerifyPasskeyRegistrationDeps
): Promise<PasskeyCredential> {
  const now = deps.clock.nowSeconds();
  const challengeRow = await deps.passkeyRepo.findChallengeById(
    command.challengeId
  );

  const usable = assertWebAuthnChallengeUsable(challengeRow, {
    expectedPurpose: "register",
    expectedUserId: command.userId,
    now,
  });

  let verification;
  try {
    verification = await deps.webauthn.verifyRegistrationResponse({
      response: command.response,
      expectedChallenge: usable.challenge,
    });
  } catch {
    throw new PasskeyDomainError(
      "PASSKEY_VERIFICATION_FAILED",
      "Could not verify passkey registration"
    );
  }

  if (!verification.verified || !verification.credential) {
    throw new PasskeyDomainError(
      "PASSKEY_VERIFICATION_FAILED",
      "Passkey registration was not verified"
    );
  }

  const cred = verification.credential;
  const duplicate = await deps.passkeyRepo.findCredentialById(cred.id);
  if (duplicate) {
    throw new PasskeyDomainError(
      "PASSKEY_ALREADY_REGISTERED",
      "This passkey is already registered"
    );
  }

  await deps.passkeyRepo.markChallengeConsumed(usable.id, now);

  const created = createPasskeyCredential({
    id: cred.id,
    userId: command.userId,
    publicKey: cred.publicKeyBase64Url,
    counter: cred.counter,
    transports: cred.transports,
    deviceType: cred.deviceType,
    backedUp: cred.backedUp,
    name: resolvePasskeyLabel(command.name, cred.deviceType),
    createdAt: now,
    lastUsedAt: null,
  });

  return deps.passkeyRepo.createCredential(created);
}
