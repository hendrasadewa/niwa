import type {
  AccessTokenSignerPort,
  ClockPort,
  IdGeneratorPort,
  MailerPort,
  PasswordHasherPort,
  TokenGeneratorPort,
  TokenHasherPort,
} from "@niwa/oauth/domain/shared";
import type { MailerRepo } from "../repositories/mailer";
import { signNiwaToken, type JwtSigningConfig } from "../utils/jwt";
import { hashPassword, verifyPassword } from "../utils/password";
import {
  generateRawRefreshToken,
  generateRawSessionToken,
  generateRawVerificationToken,
  hashToken,
} from "../utils/token";

export const systemClock: ClockPort = {
  nowSeconds: () => Math.floor(Date.now() / 1000),
};

export const uuidGenerator: IdGeneratorPort = {
  nextId: () => crypto.randomUUID(),
};

export const pbkdf2PasswordHasher: PasswordHasherPort = {
  hash: hashPassword,
  verify: verifyPassword,
};

export const sha256TokenHasher: TokenHasherPort = {
  hash: hashToken,
};

export const cryptoTokenGenerator: TokenGeneratorPort = {
  generateRefreshToken: generateRawRefreshToken,
  generateSessionToken: generateRawSessionToken,
  generateVerificationToken: generateRawVerificationToken,
};

export function createJwtAccessTokenSigner(
  config: JwtSigningConfig
): AccessTokenSignerPort {
  return {
    sign(subject, options) {
      return signNiwaToken(
        {
          id: subject.id,
          email: subject.email,
          name: subject.name,
          whatsapp_number: subject.whatsappNumber,
          app_roles: subject.appRoles,
          app_permissions: subject.appPermissions,
          created_at: subject.createdAt,
        },
        config,
        {
          ttlSeconds: options.ttlSeconds,
          appId: options.appId,
          sessionId: options.sessionId,
          amr: options.amr ? [...options.amr] : undefined,
          emailVerified: options.emailVerified,
        }
      );
    },
  };
}

export function createMailerPortAdapter(mailer: MailerRepo): MailerPort {
  return {
    sendVerificationEmail: (input) => mailer.sendVerificationEmail(input),
    sendPasswordResetEmail: (input) => mailer.sendPasswordResetEmail(input),
  };
}
