import type { PasskeyCredential } from "../entities/passkey-credential.ts";
import type { WebAuthnChallenge } from "../entities/webauthn-challenge.ts";

export interface PasskeyRepository {
  listCredentialsByUser(userId: string): Promise<readonly PasskeyCredential[]>;
  findCredentialById(credentialId: string): Promise<PasskeyCredential | null>;
  findCredentialByIdAndUser(
    credentialId: string,
    userId: string
  ): Promise<PasskeyCredential | null>;
  createCredential(credential: PasskeyCredential): Promise<PasskeyCredential>;
  renameCredentialForUser(
    credentialId: string,
    userId: string,
    name: string
  ): Promise<boolean>;
  deleteCredentialForUser(
    credentialId: string,
    userId: string
  ): Promise<boolean>;
  updateCounterAndLastUsed(
    credentialId: string,
    patch: { readonly counter: number; readonly lastUsedAt: number }
  ): Promise<void>;
  createChallenge(challenge: WebAuthnChallenge): Promise<void>;
  findChallengeById(challengeId: string): Promise<WebAuthnChallenge | null>;
  markChallengeConsumed(challengeId: string, consumedAt: number): Promise<void>;
}
