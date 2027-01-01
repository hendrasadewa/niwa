import type { ClockPort } from "@niwa/oauth/domain/shared";
import { SsoDomainError, type ConsentRepository } from "@niwa/oauth/domain/sso";

export interface RevokeAppConsentCommand {
  readonly userId: string;
  readonly appId: string;
}

export interface RevokeAppConsentDeps {
  readonly consentRepo: ConsentRepository;
  readonly clock: ClockPort;
}

export async function executeRevokeAppConsent(
  command: RevokeAppConsentCommand,
  deps: RevokeAppConsentDeps
): Promise<void> {
  const revoked = await deps.consentRepo.revoke(
    command.userId,
    command.appId,
    deps.clock.nowSeconds()
  );
  if (!revoked) {
    throw new SsoDomainError(
      "CONSENT_NOT_FOUND",
      `No active consent found for app '${command.appId}'`,
      { appId: command.appId }
    );
  }
}
