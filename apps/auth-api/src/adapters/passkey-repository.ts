import {
  createPasskeyCredential,
  createWebAuthnChallenge,
  type PasskeyCredential,
  type PasskeyRepository,
  type WebAuthnChallenge,
  type WebAuthnPurpose,
} from "@niwa/oauth/domain/passkeys";
import type {
  WebAuthnChallengeRecord,
  WebAuthnCredentialRecord,
  WebAuthnRepo,
} from "../repositories/webauthn";
import { parseJsonStringArray } from "../utils/origin";

function toDomainCredential(row: WebAuthnCredentialRecord): PasskeyCredential {
  return createPasskeyCredential({
    id: row.id,
    userId: row.user_id,
    publicKey: row.public_key,
    counter: row.counter,
    transports: parseJsonStringArray(row.transports),
    deviceType: row.device_type,
    backedUp: row.backed_up,
    name: row.name,
    createdAt: row.created_at,
    lastUsedAt: row.last_used_at ?? null,
  });
}

function toDomainChallenge(row: WebAuthnChallengeRecord): WebAuthnChallenge {
  return createWebAuthnChallenge({
    id: row.id,
    userId: row.user_id ?? null,
    challenge: row.challenge,
    purpose: row.purpose as WebAuthnPurpose,
    expiresAt: row.expires_at,
    consumedAt: row.consumed_at ?? null,
    createdAt: row.created_at,
  });
}

export function createDrizzlePasskeyRepository(
  repo: WebAuthnRepo
): PasskeyRepository {
  return {
    async listCredentialsByUser(userId) {
      const rows = await repo.listCredentialsByUser(userId);
      return rows.map(toDomainCredential);
    },

    async findCredentialById(credentialId) {
      const row = await repo.findCredentialById(credentialId);
      return row ? toDomainCredential(row) : null;
    },

    async findCredentialByIdAndUser(credentialId, userId) {
      const row = await repo.findCredentialByIdAndUser(credentialId, userId);
      return row ? toDomainCredential(row) : null;
    },

    async createCredential(credential) {
      const created = await repo.createCredential({
        id: credential.id,
        user_id: credential.userId,
        public_key: credential.publicKey,
        counter: credential.counter,
        transports: JSON.stringify(credential.transports),
        device_type: credential.deviceType,
        backed_up: credential.backedUp,
        name: credential.name,
        created_at: credential.createdAt,
        last_used_at: credential.lastUsedAt,
      });
      return toDomainCredential(created);
    },

    async renameCredentialForUser(credentialId, userId, name) {
      return repo.renameCredentialForUser(credentialId, userId, name);
    },

    async deleteCredentialForUser(credentialId, userId) {
      return repo.deleteCredentialForUser(credentialId, userId);
    },

    async updateCounterAndLastUsed(credentialId, patch) {
      await repo.updateCounterAndLastUsed(credentialId, {
        counter: patch.counter,
        last_used_at: patch.lastUsedAt,
      });
    },

    async createChallenge(challenge) {
      await repo.createChallenge({
        id: challenge.id,
        user_id: challenge.userId,
        challenge: challenge.challenge,
        purpose: challenge.purpose,
        expires_at: challenge.expiresAt,
        consumed_at: challenge.consumedAt,
        created_at: challenge.createdAt,
      });
    },

    async findChallengeById(challengeId) {
      const row = await repo.findChallengeById(challengeId);
      return row ? toDomainChallenge(row) : null;
    },

    async markChallengeConsumed(challengeId, consumedAt) {
      await repo.markChallengeConsumed(challengeId, consumedAt);
    },
  };
}
