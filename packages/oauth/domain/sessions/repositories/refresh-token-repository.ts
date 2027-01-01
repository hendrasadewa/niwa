import type { RefreshToken } from "../entities/refresh-token.ts";

export interface RefreshTokenRepository {
  create(token: RefreshToken): Promise<void>;
  findByTokenHash(tokenHash: string): Promise<RefreshToken | null>;
  revokeById(id: string, revokedAt: number): Promise<void>;
  rotateAtomically(
    previousId: string,
    nextToken: RefreshToken,
    revokedAt: number
  ): Promise<void>;
  revokeFamily(familyId: string, revokedAt: number): Promise<void>;
  revokeAllForUser(userId: string, revokedAt: number): Promise<number>;
}
