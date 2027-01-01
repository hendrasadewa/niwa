import type {
  VerificationPurpose,
  VerificationToken,
} from "../entities/verification-token.ts";

export interface VerificationTokenRepository {
  findByTokenHash(tokenHash: string): Promise<VerificationToken | null>;
  findLatestByUserAndPurpose(
    userId: string,
    purpose: VerificationPurpose
  ): Promise<VerificationToken | null>;
  invalidateActiveForUserAndPurpose(
    userId: string,
    purpose: VerificationPurpose,
    now: number
  ): Promise<void>;
  create(token: VerificationToken): Promise<void>;
  markConsumed(id: string, consumedAt: number): Promise<void>;
}
