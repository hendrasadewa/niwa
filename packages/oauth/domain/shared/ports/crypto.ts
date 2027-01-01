export interface ClockPort {
  nowSeconds(): number;
}

export interface IdGeneratorPort {
  nextId(): string;
}

export interface PasswordHasherPort {
  hash(password: string): Promise<string>;
  verify(password: string, hash: string): Promise<boolean>;
}

export interface TokenHasherPort {
  hash(rawToken: string): Promise<string>;
}

export interface TokenGeneratorPort {
  generateRefreshToken(): string;
  generateSessionToken(): string;
  generateVerificationToken(purpose: "email_verify" | "password_reset"): string;
}
