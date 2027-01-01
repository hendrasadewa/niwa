import {
  assertUserActive,
  type User,
  type UserRepository,
} from "../../domain/identity/index.ts";
import {
  assertWebAuthnChallengeUsable,
  PasskeyDomainError,
  type PasskeyRepository,
} from "../../domain/passkeys/index.ts";
import type { UserRoleRepository } from "../../domain/rbac/index.ts";
import type {
  AppPermissionMap,
  AppRoleMap,
  ClockPort,
  WebAuthnProviderPort,
} from "../../domain/shared/index.ts";

export interface VerifyPasskeyLoginCommand {
  readonly challengeId: string;
  readonly response: Record<string, unknown>;
}

export interface VerifyPasskeyLoginDeps {
  readonly userRepo: UserRepository;
  readonly userRoleRepo: UserRoleRepository;
  readonly passkeyRepo: PasskeyRepository;
  readonly webauthn: WebAuthnProviderPort;
  readonly clock: ClockPort;
}

export interface VerifyPasskeyLoginResult {
  readonly user: User;
  readonly appRoles: AppRoleMap;
  readonly appPermissions: AppPermissionMap;
}

export async function executeVerifyPasskeyLogin(
  command: VerifyPasskeyLoginCommand,
  deps: VerifyPasskeyLoginDeps
): Promise<VerifyPasskeyLoginResult> {
  const now = deps.clock.nowSeconds();
  const challengeRow = await deps.passkeyRepo.findChallengeById(
    command.challengeId
  );

  const usable = assertWebAuthnChallengeUsable(challengeRow, {
    expectedPurpose: "authenticate",
    now,
  });

  const credentialId = command.response?.id;
  if (typeof credentialId !== "string" || !credentialId) {
    throw new PasskeyDomainError(
      "PASSKEY_VERIFICATION_FAILED",
      "Passkey verification failed. Please try again."
    );
  }

  const credential = await deps.passkeyRepo.findCredentialById(credentialId);
  if (!credential) {
    throw new PasskeyDomainError(
      "PASSKEY_VERIFICATION_FAILED",
      "No account found for this passkey"
    );
  }

  const user = assertUserActive(
    await deps.userRepo.findById(credential.userId)
  );

  let verification;
  try {
    verification = await deps.webauthn.verifyAuthenticationResponse({
      response: command.response,
      expectedChallenge: usable.challenge,
      credential: {
        id: credential.id,
        publicKeyBase64Url: credential.publicKey,
        counter: credential.counter,
        transports: credential.transports,
      },
    });
  } catch {
    throw new PasskeyDomainError(
      "PASSKEY_VERIFICATION_FAILED",
      "Passkey verification failed. Please try again."
    );
  }

  if (!verification.verified) {
    throw new PasskeyDomainError(
      "PASSKEY_VERIFICATION_FAILED",
      "Passkey verification failed. Please try again."
    );
  }

  await Promise.all([
    deps.passkeyRepo.markChallengeConsumed(usable.id, now),
    deps.passkeyRepo.updateCounterAndLastUsed(credential.id, {
      counter: verification.newCounter ?? credential.counter,
      lastUsedAt: now,
    }),
  ]);

  const { appRoles, appPermissions } =
    await deps.userRoleRepo.getUserAppRolesAndPermissions(user.id);

  return {
    user,
    appRoles,
    appPermissions,
  };
}
