import { AppError } from "@niwa/api-core/errors";
import { ApplicationError } from "@niwa/oauth/application";
import { IdentityDomainError } from "@niwa/oauth/domain/identity";
import { PasskeyDomainError } from "@niwa/oauth/domain/passkeys";
import { RbacDomainError } from "@niwa/oauth/domain/rbac";
import { SessionDomainError } from "@niwa/oauth/domain/sessions";
import { SsoDomainError } from "@niwa/oauth/domain/sso";
import { AclErrors } from "./acl";
import { AuthErrors } from "./auth";
import { SsoErrors } from "./sso";

export interface MapDomainErrorOptions {
  /** Use AuthErrors instead of AclErrors for role/self-admin errors (legacy /api/v1/auth endpoints). */
  readonly errorNamespace?: "acl" | "auth" | "sso";
}

/**
 * Translates pure @niwa/oauth domain and application errors into HTTP AppErrors
 * while preserving 100% of existing API status codes and error code strings.
 */
export function mapOauthDomainError(
  err: unknown,
  options?: MapDomainErrorOptions
): never {
  const ns = options?.errorNamespace ?? "acl";

  if (err instanceof IdentityDomainError) {
    switch (err.code) {
      case "EMAIL_ALREADY_REGISTERED":
        throw AuthErrors.emailAlreadyRegistered();
      case "INVALID_CREDENTIALS":
        throw AuthErrors.invalidCredentials();
      case "INVALID_CURRENT_PASSWORD":
        throw AuthErrors.invalidCurrentPassword();
      case "USER_INACTIVE_OR_MISSING":
        throw AuthErrors.userNotFoundOrInactive(err.message);
      case "EMAIL_ALREADY_VERIFIED":
        throw AuthErrors.emailAlreadyVerified();
      case "VERIFICATION_RESEND_RATE_LIMITED":
        throw AuthErrors.verificationResendRateLimited(
          err.retryAfterSeconds ?? 60
        );
      case "VERIFICATION_TOKEN_INVALID":
        throw AuthErrors.invalidOrExpiredVerificationToken(err.message);
      case "CANNOT_DEACTIVATE_SELF":
        throw AclErrors.cannotDeactivateSelf();
    }
  }

  if (err instanceof SessionDomainError) {
    switch (err.code) {
      case "REFRESH_TOKEN_INVALID":
        throw AuthErrors.refreshTokenInvalid();
      case "REFRESH_TOKEN_REUSED":
        throw AuthErrors.refreshTokenReused();
      case "REFRESH_TOKEN_EXPIRED":
        throw AuthErrors.refreshTokenExpired();
      case "SESSION_NOT_FOUND":
        throw SsoErrors.sessionNotFound();
    }
  }

  if (err instanceof SsoDomainError) {
    switch (err.code) {
      case "APP_NOT_FOUND":
        throw SsoErrors.appNotFound(err.appId ?? "");
      case "INVALID_REDIRECT_URI":
        throw SsoErrors.invalidRedirectUri();
      case "CONSENT_NOT_FOUND":
        throw SsoErrors.consentNotFound(err.appId ?? "");
    }
  }

  if (err instanceof PasskeyDomainError) {
    switch (err.code) {
      case "PASSKEY_CHALLENGE_INVALID":
        throw AuthErrors.passkeyChallengeInvalid();
      case "PASSKEY_VERIFICATION_FAILED":
        throw AuthErrors.passkeyVerificationFailed(err.message);
      case "PASSKEY_NOT_FOUND":
        throw AuthErrors.passkeyNotFound();
      case "PASSKEY_ALREADY_REGISTERED":
        throw AuthErrors.passkeyAlreadyRegistered();
    }
  }

  if (err instanceof RbacDomainError) {
    switch (err.code) {
      case "APP_ALREADY_EXISTS":
        throw AclErrors.appAlreadyExists(err.appId ?? "");
      case "APP_NOT_FOUND":
        throw ns === "sso"
          ? SsoErrors.appNotFound(err.appId ?? "")
          : AclErrors.appNotFound(err.appId ?? "");
      case "ROLE_ALREADY_EXISTS":
        throw AclErrors.roleAlreadyExists(err.appId ?? "", err.roleName ?? "");
      case "ROLE_NOT_FOUND":
        throw AclErrors.roleNotFound();
      case "ROLE_NOT_FOUND_FOR_APP":
        throw ns === "auth"
          ? AuthErrors.roleNotFoundForApp(err.appId ?? "", err.roleName ?? "")
          : AclErrors.roleNotFoundForApp(err.appId ?? "", err.roleName ?? "");
      case "PROTECTED_ROLE":
        throw AclErrors.protectedRole(err.roleName ?? "");
      case "UNKNOWN_PERMISSION_SLUGS":
        throw AclErrors.unknownPermissionSlugs(
          err.appId ?? "",
          [...(err.missing ?? [])]
        );
      case "PERMISSION_ALREADY_EXISTS":
        throw AclErrors.permissionAlreadyExists(
          err.appId ?? "",
          err.permissionSlug ?? ""
        );
      case "PERMISSION_NOT_FOUND":
        throw AclErrors.permissionNotFound();
      case "ADMIN_REQUIRED_FOR_GRANT":
        throw AuthErrors.adminRequiredForGrant();
      case "ADMIN_REQUIRED_FOR_REVOKE":
        throw AuthErrors.adminRequiredForRevoke();
      case "CANNOT_REVOKE_OWN_ADMIN":
        throw ns === "auth"
          ? AuthErrors.cannotRevokeOwnAdmin()
          : AclErrors.cannotRevokeOwnAdmin();
      case "CANNOT_REMOVE_LAST_ADMIN":
        throw AclErrors.cannotRemoveLastAdmin();
      case "UNKNOWN_ROLE_NAMES":
        throw AclErrors.unknownRoleNames(
          err.appId ?? "",
          [...(err.missing ?? [])]
        );
    }
  }

  if (err instanceof ApplicationError) {
    switch (err.code) {
      case "APP_NOT_FOUND": {
        const appId = String(err.metadata?.appId ?? "");
        throw ns === "sso"
          ? SsoErrors.appNotFound(appId)
          : AclErrors.appNotFound(appId);
      }
      case "ROLE_NOT_FOUND":
        throw AclErrors.roleNotFound();
      case "PERMISSION_NOT_FOUND":
        throw AclErrors.permissionNotFound();
      case "USER_NOT_FOUND":
        throw AclErrors.userNotFound();
      case "TARGET_USER_NOT_FOUND":
        throw AuthErrors.targetUserNotFound(err.message);
      case "USER_NOT_FOUND_OR_INACTIVE":
        throw AuthErrors.userNotFoundOrInactive(err.message);
      case "SESSION_NOT_FOUND":
        throw SsoErrors.sessionNotFound();
      case "CONSENT_NOT_FOUND":
        throw SsoErrors.consentNotFound(String(err.metadata?.appId ?? ""));
      case "PASSKEY_NOT_FOUND":
        throw AuthErrors.passkeyNotFound();
      default:
        throw new AppError({
          status: 404,
          error: "NotFound",
          code: err.code,
          message: err.message,
        });
    }
  }

  throw err;
}
