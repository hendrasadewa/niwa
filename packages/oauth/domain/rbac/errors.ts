export type RbacDomainErrorCode =
  | "APP_ALREADY_EXISTS"
  | "APP_NOT_FOUND"
  | "ROLE_ALREADY_EXISTS"
  | "ROLE_NOT_FOUND"
  | "ROLE_NOT_FOUND_FOR_APP"
  | "PROTECTED_ROLE"
  | "UNKNOWN_PERMISSION_SLUGS"
  | "PERMISSION_ALREADY_EXISTS"
  | "PERMISSION_NOT_FOUND"
  | "ADMIN_REQUIRED_FOR_GRANT"
  | "ADMIN_REQUIRED_FOR_REVOKE"
  | "CANNOT_REVOKE_OWN_ADMIN"
  | "CANNOT_REMOVE_LAST_ADMIN"
  | "UNKNOWN_ROLE_NAMES";

export interface RbacDomainErrorDetails {
  readonly appId?: string;
  readonly roleName?: string;
  readonly permissionSlug?: string;
  readonly missing?: readonly string[];
}

export class RbacDomainError extends Error {
  readonly code: RbacDomainErrorCode;
  readonly appId?: string;
  readonly roleName?: string;
  readonly permissionSlug?: string;
  readonly missing?: readonly string[];

  constructor(
    code: RbacDomainErrorCode,
    message: string,
    details?: RbacDomainErrorDetails
  ) {
    super(message);
    this.name = "RbacDomainError";
    this.code = code;
    this.appId = details?.appId;
    this.roleName = details?.roleName;
    this.permissionSlug = details?.permissionSlug;
    this.missing = details?.missing;
  }
}
