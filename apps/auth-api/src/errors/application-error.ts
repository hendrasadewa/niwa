export type ApplicationErrorCode =
  | "USER_NOT_FOUND"
  | "USER_NOT_FOUND_OR_INACTIVE"
  | "TARGET_USER_NOT_FOUND"
  | "APP_NOT_FOUND"
  | "ROLE_NOT_FOUND"
  | "PERMISSION_NOT_FOUND"
  | "SESSION_NOT_FOUND"
  | "CONSENT_NOT_FOUND"
  | "PASSKEY_NOT_FOUND";

export class ApplicationError extends Error {
  readonly code: ApplicationErrorCode;
  readonly metadata?: Record<string, unknown>;

  constructor(
    code: ApplicationErrorCode,
    message: string,
    metadata?: Record<string, unknown>
  ) {
    super(message);
    this.name = "ApplicationError";
    this.code = code;
    this.metadata = metadata;
  }
}
