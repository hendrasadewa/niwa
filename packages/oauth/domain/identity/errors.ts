export type IdentityDomainErrorCode =
  | "EMAIL_ALREADY_REGISTERED"
  | "INVALID_CREDENTIALS"
  | "INVALID_CURRENT_PASSWORD"
  | "USER_INACTIVE_OR_MISSING"
  | "EMAIL_ALREADY_VERIFIED"
  | "VERIFICATION_RESEND_RATE_LIMITED"
  | "VERIFICATION_TOKEN_INVALID"
  | "CANNOT_DEACTIVATE_SELF";

export class IdentityDomainError extends Error {
  readonly code: IdentityDomainErrorCode;
  readonly retryAfterSeconds?: number;

  constructor(
    code: IdentityDomainErrorCode,
    message: string,
    options?: { readonly retryAfterSeconds?: number }
  ) {
    super(message);
    this.name = "IdentityDomainError";
    this.code = code;
    this.retryAfterSeconds = options?.retryAfterSeconds;
  }
}
