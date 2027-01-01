export type PasskeyDomainErrorCode =
  | "PASSKEY_CHALLENGE_INVALID"
  | "PASSKEY_VERIFICATION_FAILED"
  | "PASSKEY_NOT_FOUND"
  | "PASSKEY_ALREADY_REGISTERED";

export class PasskeyDomainError extends Error {
  readonly code: PasskeyDomainErrorCode;

  constructor(code: PasskeyDomainErrorCode, message: string) {
    super(message);
    this.name = "PasskeyDomainError";
    this.code = code;
  }
}
