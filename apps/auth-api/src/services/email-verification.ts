import {
  executeRequestPasswordReset,
  executeResetPassword,
  executeSendVerificationEmail,
  executeVerifyEmail,
} from "@niwa/oauth/application";
import { createDrizzleIdpSessionRepository } from "../adapters/idp-session-repository";
import {
  createMailerPortAdapter,
  cryptoTokenGenerator,
  pbkdf2PasswordHasher,
  sha256TokenHasher,
  systemClock,
  uuidGenerator,
} from "../adapters/infra-ports";
import { createDrizzleRefreshTokenRepository } from "../adapters/refresh-token-repository";
import { createDrizzleUserRepository } from "../adapters/user-repository";
import { createDrizzleVerificationTokenRepository } from "../adapters/verification-token-repository";
import { mapOauthDomainError } from "../errors/map-domain-error";
import type { IdpSessionRepo } from "../repositories/idp-sessions";
import type { MailerRepo } from "../repositories/mailer";
import type { RefreshTokenRepo } from "../repositories/refresh-tokens";
import type { UserRepo } from "../repositories/users";
import type { VerificationTokenRepo } from "../repositories/verification-tokens";

export type EmailVerificationServiceDeps = {
  userRepo: UserRepo;
  verificationTokenRepo: VerificationTokenRepo;
  idpSessionRepo: IdpSessionRepo;
  refreshTokenRepo: RefreshTokenRepo;
  mailer: MailerRepo;
  config: {
    authWebUrl: string;
  };
};

export function createEmailVerificationService({
  userRepo,
  verificationTokenRepo,
  idpSessionRepo,
  refreshTokenRepo,
  mailer,
  config,
}: EmailVerificationServiceDeps) {
  const domainUserRepo = createDrizzleUserRepository(userRepo);
  const domainVerificationRepo = createDrizzleVerificationTokenRepository(
    verificationTokenRepo
  );
  const domainIdpSessionRepo =
    createDrizzleIdpSessionRepository(idpSessionRepo);
  const domainRefreshTokenRepo =
    createDrizzleRefreshTokenRepository(refreshTokenRepo);
  const mailerPort = createMailerPortAdapter(mailer);

  return {
    async sendVerificationEmail(input: {
      userId: string;
      enforceCooldown?: boolean;
    }): Promise<void> {
      try {
        await executeSendVerificationEmail(
          {
            userId: input.userId,
            authWebUrl: config.authWebUrl,
            enforceCooldown: input.enforceCooldown,
          },
          {
            userRepo: domainUserRepo,
            verificationTokenRepo: domainVerificationRepo,
            mailer: mailerPort,
            tokenGenerator: cryptoTokenGenerator,
            tokenHasher: sha256TokenHasher,
            ids: uuidGenerator,
            clock: systemClock,
          }
        );
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "auth" });
      }
    },

    async verifyEmail(rawToken: string): Promise<{ email_verified_at: number }> {
      try {
        const res = await executeVerifyEmail(
          { rawToken },
          {
            userRepo: domainUserRepo,
            verificationTokenRepo: domainVerificationRepo,
            tokenHasher: sha256TokenHasher,
            clock: systemClock,
          }
        );
        return { email_verified_at: res.emailVerifiedAt };
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "auth" });
      }
    },

    async requestPasswordReset(email: string): Promise<void> {
      await executeRequestPasswordReset(
        {
          email,
          authWebUrl: config.authWebUrl,
        },
        {
          userRepo: domainUserRepo,
          verificationTokenRepo: domainVerificationRepo,
          mailer: mailerPort,
          tokenGenerator: cryptoTokenGenerator,
          tokenHasher: sha256TokenHasher,
          ids: uuidGenerator,
          clock: systemClock,
        }
      );
    },

    async resetPassword(input: {
      rawToken: string;
      newPassword: string;
    }): Promise<{ revoked_sessions: number }> {
      try {
        const res = await executeResetPassword(
          {
            rawToken: input.rawToken,
            newPassword: input.newPassword,
          },
          {
            userRepo: domainUserRepo,
            verificationTokenRepo: domainVerificationRepo,
            idpSessionRepo: domainIdpSessionRepo,
            refreshTokenRepo: domainRefreshTokenRepo,
            passwordHasher: pbkdf2PasswordHasher,
            tokenHasher: sha256TokenHasher,
            clock: systemClock,
          }
        );
        return { revoked_sessions: res.revokedSessions };
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "auth" });
      }
    },
  };
}

export type EmailVerificationService = ReturnType<
  typeof createEmailVerificationService
>;
