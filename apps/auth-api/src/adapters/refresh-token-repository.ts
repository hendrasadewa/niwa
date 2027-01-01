import {
  createRefreshToken,
  type RefreshToken,
  type RefreshTokenRepository,
} from "@niwa/oauth/domain/sessions";
import type {
  RefreshTokenRecord,
  RefreshTokenRepo,
} from "../repositories/refresh-tokens";

function toDomainRefreshToken(row: RefreshTokenRecord): RefreshToken {
  return createRefreshToken({
    id: row.id,
    userId: row.user_id,
    familyId: row.family_id,
    tokenHash: row.token_hash,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at ?? null,
    replacedById: row.replaced_by_id ?? null,
    userAgent: row.user_agent ?? null,
    createdAt: row.created_at,
  });
}

function toDbRefreshToken(token: RefreshToken) {
  return {
    id: token.id,
    user_id: token.userId,
    family_id: token.familyId,
    token_hash: token.tokenHash,
    expires_at: token.expiresAt,
    revoked_at: token.revokedAt,
    replaced_by_id: token.replacedById,
    user_agent: token.userAgent,
    created_at: token.createdAt,
  };
}

export function createDrizzleRefreshTokenRepository(
  repo: RefreshTokenRepo
): RefreshTokenRepository {
  return {
    async create(token: RefreshToken) {
      await repo.create(toDbRefreshToken(token));
    },

    async findByTokenHash(tokenHash: string) {
      const row = await repo.findByTokenHash(tokenHash);
      return row ? toDomainRefreshToken(row) : null;
    },

    async revokeById(id: string, revokedAt: number) {
      await repo.revokeById(id, revokedAt);
    },

    async rotateAtomically(
      previousId: string,
      nextToken: RefreshToken,
      revokedAt: number
    ) {
      await repo.rotateAtomically(
        previousId,
        toDbRefreshToken(nextToken),
        revokedAt
      );
    },

    async revokeFamily(familyId: string, revokedAt: number) {
      await repo.revokeFamily(familyId, revokedAt);
    },

    async revokeAllForUser(userId: string, revokedAt: number) {
      return repo.revokeAllForUser(userId, revokedAt);
    },
  };
}
