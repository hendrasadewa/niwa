export type SessionDomainErrorCode =
  | "REFRESH_TOKEN_INVALID"
  | "REFRESH_TOKEN_REUSED"
  | "REFRESH_TOKEN_EXPIRED"
  | "SESSION_NOT_FOUND";

export class SessionDomainError extends Error {
  readonly code: SessionDomainErrorCode;

  constructor(code: SessionDomainErrorCode, message: string) {
    super(message);
    this.name = "SessionDomainError";
    this.code = code;
  }
}
