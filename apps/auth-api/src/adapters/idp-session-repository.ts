import type {
  IdpSession,
  IdpSessionRepository,
} from "@niwa/oauth/domain/sessions";
import type { IdpSessionRepo } from "../repositories/idp-sessions";

export function createDrizzleIdpSessionRepository(
  repo: IdpSessionRepo
): IdpSessionRepository {
  return {
    async create(session: IdpSession) {
      await repo.create({
        id: session.id,
        user_id: session.userId,
        session_hash: session.sessionHash,
        amr: JSON.stringify(session.amr),
        ip_address: session.ipAddress,
        user_agent: session.userAgent,
        last_seen_at: session.lastSeenAt,
        expires_at: session.expiresAt,
        revoked_at: session.revokedAt,
        created_at: session.createdAt,
      });
    },

    async revokeById(sessionId: string, revokedAt: number) {
      await repo.revokeById(sessionId, revokedAt);
    },

    async revokeForUserById(
      userId: string,
      sessionId: string,
      revokedAt: number
    ) {
      return repo.revokeForUserById(userId, sessionId, revokedAt);
    },

    async revokeAllExcept(
      userId: string,
      keepSessionId: string,
      revokedAt: number
    ) {
      return repo.revokeAllExcept(userId, keepSessionId, revokedAt);
    },

    async revokeAllForUser(userId: string, revokedAt: number) {
      return repo.revokeAllForUser(userId, revokedAt);
    },
  };
}
