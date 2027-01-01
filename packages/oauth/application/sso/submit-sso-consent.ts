import type {
  AppRepository,
  RoleRepository,
  UserRoleRepository,
} from "../../domain/rbac/index.ts";
import type { ClockPort } from "../../domain/shared/index.ts";
import {
  assertValidRedirectUri,
  createUserAppConsent,
  SsoDomainError,
  type ConsentRepository,
} from "../../domain/sso/index.ts";

export interface SubmitSsoConsentCommand {
  readonly userId: string;
  readonly appId: string;
  readonly decision: "approve" | "deny";
  readonly redirectUri?: string;
}

export interface SubmitSsoConsentDeps {
  readonly appRepo: AppRepository;
  readonly roleRepo: RoleRepository;
  readonly userRoleRepo: UserRoleRepository;
  readonly consentRepo: ConsentRepository;
  readonly clock: ClockPort;
}

export interface SubmitSsoConsentResult {
  readonly approved: boolean;
  readonly appId: string;
  readonly redirectUri?: string;
}

export async function executeSubmitSsoConsent(
  command: SubmitSsoConsentCommand,
  deps: SubmitSsoConsentDeps
): Promise<SubmitSsoConsentResult> {
  const app = await deps.appRepo.findById(command.appId);
  if (!app) {
    throw new SsoDomainError(
      "APP_NOT_FOUND",
      `Application '${command.appId}' is not registered`,
      { appId: command.appId }
    );
  }

  if (command.redirectUri) {
    assertValidRedirectUri(command.redirectUri, app.allowedRedirectUris);
  }

  const now = deps.clock.nowSeconds();

  if (command.decision === "approve") {
    await deps.consentRepo.upsertApprove(
      createUserAppConsent({
        userId: command.userId,
        appId: app.id,
        consentedAt: now,
      })
    );

    if (app.defaultRoleName) {
      const defaultRole = await deps.roleRepo.findByAppAndName(
        app.id,
        app.defaultRoleName
      );
      if (defaultRole) {
        await deps.userRoleRepo.assignRoles([
          {
            userId: command.userId,
            appId: app.id,
            roleId: defaultRole.id,
          },
        ]);
      }
    }

    return {
      approved: true,
      appId: app.id,
      ...(command.redirectUri ? { redirectUri: command.redirectUri } : {}),
    };
  }

  await deps.consentRepo.revoke(command.userId, app.id, now);
  return {
    approved: false,
    appId: app.id,
    ...(command.redirectUri ? { redirectUri: command.redirectUri } : {}),
  };
}
