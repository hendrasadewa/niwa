import {
  createVerificationToken,
  type VerificationPurpose,
  type VerificationToken,
  type VerificationTokenRepository,
} from "@niwa/oauth/domain/identity";
import type {
  VerificationTokenRecord,
  VerificationTokenRepo,
} from "../repositories/verification-tokens";

function toDomainToken(row: VerificationTokenRecord): VerificationToken {
  return createVerificationToken({
    id: row.id,
    userId: row.user_id,
    purpose: row.purpose as VerificationPurpose,
    tokenHash: row.token_hash,
    expiresAt: row.expires_at,
    consumedAt: row.consumed_at ?? null,
    createdAt: row.created_at,
  });
}

export function createDrizzleVerificationTokenRepository(
  repo: VerificationTokenRepo
): VerificationTokenRepository {
  return {
    async findByTokenHash(tokenHash: string) {
      const row = await repo.findByTokenHash(tokenHash);
      return row ? toDomainToken(row) : null;
    },

    async findLatestByUserAndPurpose(userId, purpose) {
      const row = await repo.findLatestByUserAndPurpose(userId, purpose);
      return row ? toDomainToken(row) : null;
    },

    async invalidateActiveForUserAndPurpose(userId, purpose, now) {
      await repo.invalidateActiveForUserAndPurpose(userId, purpose, now);
    },

    async create(token: VerificationToken) {
      await repo.create({
        id: token.id,
        user_id: token.userId,
        purpose: token.purpose,
        token_hash: token.tokenHash,
        expires_at: token.expiresAt,
        consumed_at: token.consumedAt,
        created_at: token.createdAt,
      });
    },

    async markConsumed(id, consumedAt) {
      await repo.markConsumed(id, consumedAt);
    },
  };
}
