import type { UserAppConsent } from "../entities/user-app-consent.ts";

export interface ConsentRepository {
  findByUserAndApp(
    userId: string,
    appId: string
  ): Promise<UserAppConsent | null>;
  upsertApprove(consent: UserAppConsent): Promise<void>;
  revoke(userId: string, appId: string, revokedAt: number): Promise<boolean>;
}
