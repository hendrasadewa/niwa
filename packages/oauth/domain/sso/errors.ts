export type SsoDomainErrorCode =
  | "APP_NOT_FOUND"
  | "INVALID_REDIRECT_URI"
  | "CONSENT_NOT_FOUND";

export class SsoDomainError extends Error {
  readonly code: SsoDomainErrorCode;
  readonly appId?: string;

  constructor(
    code: SsoDomainErrorCode,
    message: string,
    options?: { readonly appId?: string }
  ) {
    super(message);
    this.name = "SsoDomainError";
    this.code = code;
    this.appId = options?.appId;
  }
}
