import type { IdpSession } from "../entities/idp-session.ts";

export interface IdpSessionRepository {
  create(session: IdpSession): Promise<void>;
  revokeById(sessionId: string, revokedAt: number): Promise<void>;
  revokeForUserById(
    userId: string,
    sessionId: string,
    revokedAt: number
  ): Promise<boolean>;
  revokeAllExcept(
    userId: string,
    keepSessionId: string,
    revokedAt: number
  ): Promise<number>;
  revokeAllForUser(userId: string, revokedAt: number): Promise<number>;
}
