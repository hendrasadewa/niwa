import {
  executeDeletePasskey,
  executeRenamePasskey,
  executeStartPasskeyLogin,
  executeStartPasskeyRegistration,
  executeVerifyPasskeyLogin,
  executeVerifyPasskeyRegistration,
} from "@niwa/oauth/application";
import type { PasskeyCredential } from "@niwa/oauth/domain/passkeys";
import { systemClock, uuidGenerator } from "../adapters/infra-ports";
import { createDrizzlePasskeyRepository } from "../adapters/passkey-repository";
import { createDrizzleUserRepository } from "../adapters/user-repository";
import { createDrizzleUserRoleRepository } from "../adapters/user-role-repository";
import { createSimpleWebAuthnAdapter } from "../adapters/webauthn-adapter";
import { mapOauthDomainError } from "../errors/map-domain-error";
import type { RoleRepo } from "../repositories/roles";
import type { UserRepo } from "../repositories/users";
import type {
  WebAuthnCredentialRecord,
  WebAuthnRepo,
} from "../repositories/webauthn";
import type { AuthUserResponse } from "../types/auth";
import { parseJsonStringArray } from "../utils/origin";
import type { ResolvedWebAuthnConfig } from "../utils/webauthn";
import { toAuthUserResponseFromDomain } from "./mappers/user";

export type PasskeyResponse = {
  id: string;
  name: string;
  device_type: string;
  backed_up: boolean;
  transports: string[];
  created_at: number;
  last_used_at: number | null;
};

export type PasskeyServiceDeps = {
  userRepo: UserRepo;
  roleRepo: RoleRepo;
  webauthnRepo: WebAuthnRepo;
  config: ResolvedWebAuthnConfig;
};

function toPasskeyResponseFromRecord(
  record: WebAuthnCredentialRecord
): PasskeyResponse {
  return {
    id: record.id,
    name: record.name,
    device_type: record.device_type,
    backed_up: record.backed_up,
    transports: parseJsonStringArray(record.transports),
    created_at: record.created_at,
    last_used_at: record.last_used_at ?? null,
  };
}

function toPasskeyResponseFromDomain(
  credential: PasskeyCredential
): PasskeyResponse {
  return {
    id: credential.id,
    name: credential.name,
    device_type: credential.deviceType,
    backed_up: credential.backedUp,
    transports: [...credential.transports],
    created_at: credential.createdAt,
    last_used_at: credential.lastUsedAt,
  };
}

export function createPasskeyService({
  userRepo,
  roleRepo,
  webauthnRepo,
  config,
}: PasskeyServiceDeps) {
  const domainUserRepo = createDrizzleUserRepository(userRepo);
  const domainUserRoleRepo = createDrizzleUserRoleRepository(roleRepo);
  const domainPasskeyRepo = createDrizzlePasskeyRepository(webauthnRepo);
  const webauthn = createSimpleWebAuthnAdapter(config);

  return {
    // CQRS-Lite direct read
    async listPasskeys(userId: string): Promise<PasskeyResponse[]> {
      const rows = await webauthnRepo.listCredentialsByUser(userId);
      return rows.map(toPasskeyResponseFromRecord);
    },

    async startRegistration(user: AuthUserResponse) {
      const res = await executeStartPasskeyRegistration(
        {
          userId: user.id,
          userEmail: user.email,
          userDisplayName: user.name,
        },
        {
          passkeyRepo: domainPasskeyRepo,
          webauthn,
          ids: uuidGenerator,
          clock: systemClock,
        }
      );
      return { challenge_id: res.challengeId, options: res.options };
    },

    async verifyRegistration(input: {
      user: AuthUserResponse;
      challengeId: string;
      name?: string;
      response: Record<string, unknown>;
    }): Promise<{ passkey: PasskeyResponse }> {
      try {
        const created = await executeVerifyPasskeyRegistration(
          {
            userId: input.user.id,
            challengeId: input.challengeId,
            name: input.name,
            response: input.response,
          },
          {
            passkeyRepo: domainPasskeyRepo,
            webauthn,
            clock: systemClock,
          }
        );
        return { passkey: toPasskeyResponseFromDomain(created) };
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "auth" });
      }
    },

    async renamePasskey(input: {
      userId: string;
      passkeyId: string;
      name: string;
    }): Promise<{ passkey: PasskeyResponse }> {
      try {
        const updated = await executeRenamePasskey(input, {
          passkeyRepo: domainPasskeyRepo,
        });
        return { passkey: toPasskeyResponseFromDomain(updated) };
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "auth" });
      }
    },

    async deletePasskey(input: {
      userId: string;
      passkeyId: string;
    }): Promise<void> {
      try {
        await executeDeletePasskey(input, {
          passkeyRepo: domainPasskeyRepo,
        });
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "auth" });
      }
    },

    async startLogin(_email?: string) {
      const res = await executeStartPasskeyLogin({
        passkeyRepo: domainPasskeyRepo,
        webauthn,
        ids: uuidGenerator,
        clock: systemClock,
      });
      return { challenge_id: res.challengeId, options: res.options };
    },

    async verifyLogin(input: {
      challengeId: string;
      response: Record<string, unknown>;
    }): Promise<{ user: AuthUserResponse }> {
      try {
        const res = await executeVerifyPasskeyLogin(input, {
          userRepo: domainUserRepo,
          userRoleRepo: domainUserRoleRepo,
          passkeyRepo: domainPasskeyRepo,
          webauthn,
          clock: systemClock,
        });

        return {
          user: toAuthUserResponseFromDomain(
            res.user,
            res.appRoles,
            res.appPermissions
          ),
        };
      } catch (err) {
        mapOauthDomainError(err, { errorNamespace: "auth" });
      }
    },
  };
}

export type PasskeyService = ReturnType<typeof createPasskeyService>;
