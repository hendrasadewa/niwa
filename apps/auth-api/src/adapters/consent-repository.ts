import {
  createUserAppConsent,
  type ConsentRepository,
  type UserAppConsent,
} from "@niwa/oauth/domain/sso";
import type { ConsentRepo, UserAppConsentRecord } from "../repositories/consents";
import { parseJsonStringArray } from "../utils/origin";

function toDomainConsent(row: UserAppConsentRecord): UserAppConsent {
  return createUserAppConsent({
    userId: row.user_id,
    appId: row.app_id,
    grantedScopes: parseJsonStringArray(row.granted_scopes),
    consentedAt: row.consented_at,
    revokedAt: row.revoked_at ?? null,
  });
}

export function createDrizzleConsentRepository(
  repo: ConsentRepo
): ConsentRepository {
  return {
    async findByUserAndApp(userId, appId) {
      const row = await repo.findByUserAndApp(userId, appId);
      return row ? toDomainConsent(row) : null;
    },

    async upsertApprove(consent) {
      await repo.upsertApprove({
        user_id: consent.userId,
        app_id: consent.appId,
        granted_scopes: JSON.stringify(consent.grantedScopes),
        consented_at: consent.consentedAt,
      });
    },

    async revoke(userId, appId, revokedAt) {
      return repo.revoke(userId, appId, revokedAt);
    },
  };
}
