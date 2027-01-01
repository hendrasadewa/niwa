import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  executeExchangeSsoToken,
  executeRevokeAppConsent,
  executeStartPasskeyLogin,
  executeStartPasskeyRegistration,
  executeSubmitSsoConsent,
  executeVerifyPasskeyLogin,
  executeVerifyPasskeyRegistration,
} from "../src/services/use-cases/index.ts";
import { createUser, type UserRepository } from "@niwa/oauth/domain/identity";
import {
  PasskeyDomainError,
  type PasskeyCredential,
  type PasskeyRepository,
  type WebAuthnChallenge,
} from "@niwa/oauth/domain/passkeys";
import {
  createRegisteredApp,
  createRole,
  type AppRepository,
  type RoleRepository,
  type UserRoleRepository,
} from "@niwa/oauth/domain/rbac";
import {
  isValidRedirectUri,
  SsoDomainError,
  type ConsentRepository,
  type UserAppConsent,
} from "@niwa/oauth/domain/sso";

describe("SSO Domain & Use Cases", () => {
  it("prevents open redirects on redirect_uri validation", () => {
    const allowed = ["https://toko.hendrasadewa.com/auth/callback"];
    assert.equal(
      isValidRedirectUri("https://toko.hendrasadewa.com/auth/callback", allowed),
      true
    );
    assert.equal(
      isValidRedirectUri(
        "https://toko.hendrasadewa.com/auth/callback/done?x=1",
        allowed
      ),
      true
    );
    assert.equal(
      isValidRedirectUri("https://toko.hendrasadewa.com/auth/callback2", allowed),
      false
    );
    assert.equal(isValidRedirectUri("//evil.com/callback", allowed), false);
    assert.equal(
      isValidRedirectUri(
        "https://user:pass@toko.hendrasadewa.com/auth/callback",
        allowed
      ),
      false
    );
    assert.equal(
      isValidRedirectUri("javascript:alert(1)", allowed),
      false
    );
  });

  it("handles unauthenticated -> consent_required -> approve -> authenticated -> revoke lifecycle", async () => {
    const app = createRegisteredApp({
      id: "toko",
      name: "Toko",
      description: "Micro-ecommerce",
      allowedRedirectUris: ["https://toko.hendrasadewa.com/callback"],
      defaultRoleName: "member",
      requireConsent: true,
    });
    const consents = new Map<string, UserAppConsent>();
    const assignedRoles: string[] = [];

    const appRepo: AppRepository = {
      async findById(id) {
        return id === "toko" ? app : null;
      },
      async save() {},
    };
    const consentRepo: ConsentRepository = {
      async findByUserAndApp(userId, appId) {
        return consents.get(`${userId}:${appId}`) ?? null;
      },
      async upsertApprove(c) {
        consents.set(`${c.userId}:${c.appId}`, c);
      },
      async revoke(userId, appId, revokedAt) {
        const key = `${userId}:${appId}`;
        const existing = consents.get(key);
        if (!existing || existing.revokedAt !== null) return false;
        consents.set(key, { ...existing, revokedAt });
        return true;
      },
    };
    const roleRepo: RoleRepository = {
      async findById() {
        return null;
      },
      async findByAppAndName(appId, name) {
        return appId === "toko" && name === "member"
          ? createRole({ appId, name, description: "Member" })
          : null;
      },
      async findByAppAndNames() {
        return [];
      },
      async save() {},
      async saveManyIgnoreConflicts() {},
      async replacePermissions() {},
      async deleteById() {},
    };
    const userRoleRepo: UserRoleRepository = {
      async assignRoles(list) {
        for (const a of list) assignedRoles.push(a.roleId);
      },
      async revokeRole() {},
      async replaceAppRoles() {},
      async getUserAppRolesAndPermissions() {
        return { appRoles: {}, appPermissions: {} };
      },
    };
    const tokenSigner = {
      async sign() {
        return "signed-sso-jwt";
      },
    };
    const clock = { nowSeconds: () => 1_700_000_000 };

    const subject = {
      id: "u1",
      email: "u1@example.com",
      name: "User 1",
      whatsappNumber: "",
      isActive: true,
      emailVerifiedAt: 1_699_000_000,
      appRoles: { toko: ["member"] },
      appPermissions: {},
      createdAt: 1_699_000_000,
      updatedAt: 1_699_000_000,
    };

    const unauth = await executeExchangeSsoToken(
      {
        appId: "toko",
        accessTokenTtl: 900,
        authWebUrl: "https://auth.hendrasadewa.com",
      },
      { appRepo, consentRepo, tokenSigner }
    );
    assert.equal(unauth.status, "unauthenticated");

    const needsConsent = await executeExchangeSsoToken(
      {
        appId: "toko",
        redirectUri: "https://toko.hendrasadewa.com/callback",
        session: { id: "s1", amr: ["pwd"] },
        subject,
        accessTokenTtl: 900,
        authWebUrl: "https://auth.hendrasadewa.com",
      },
      { appRepo, consentRepo, tokenSigner }
    );
    assert.equal(needsConsent.status, "consent_required");

    const approved = await executeSubmitSsoConsent(
      {
        userId: "u1",
        appId: "toko",
        decision: "approve",
        redirectUri: "https://toko.hendrasadewa.com/callback",
      },
      { appRepo, roleRepo, userRoleRepo, consentRepo, clock }
    );
    assert.equal(approved.approved, true);
    assert.deepEqual(assignedRoles, ["toko:role-member"]);

    const authed = await executeExchangeSsoToken(
      {
        appId: "toko",
        session: { id: "s1", amr: ["pwd"] },
        subject,
        accessTokenTtl: 900,
        authWebUrl: "https://auth.hendrasadewa.com",
      },
      { appRepo, consentRepo, tokenSigner }
    );
    assert.equal(authed.status, "authenticated");

    await executeRevokeAppConsent(
      { userId: "u1", appId: "toko" },
      { consentRepo, clock }
    );

    await assert.rejects(
      () =>
        executeRevokeAppConsent(
          { userId: "u1", appId: "toko" },
          { consentRepo, clock }
        ),
      (err: unknown) =>
        err instanceof SsoDomainError && err.code === "CONSENT_NOT_FOUND"
    );
  });
});

describe("Passkeys Domain & Use Cases", () => {
  it("registers a passkey and verifies login while consuming challenges", async () => {
    let now = 1_700_000_000;
    let seq = 0;
    const creds = new Map<string, PasskeyCredential>();
    const challenges = new Map<string, WebAuthnChallenge>();

    const user = createUser({
      id: "u1",
      email: "u1@example.com",
      passwordHash: "hash",
      name: "User 1",
      createdAt: now,
    });

    const userRepo: UserRepository = {
      async findById(id) {
        return id === "u1" ? user : null;
      },
      async findByEmail() {
        return null;
      },
      async create() {},
      async updateProfile() {},
      async updatePassword() {},
      async updateStatus() {},
      async markEmailVerified() {},
    };

    const userRoleRepo: UserRoleRepository = {
      async assignRoles() {},
      async revokeRole() {},
      async replaceAppRoles() {},
      async getUserAppRolesAndPermissions() {
        return { appRoles: {}, appPermissions: {} };
      },
    };

    const passkeyRepo: PasskeyRepository = {
      async listCredentialsByUser(userId) {
        return [...creds.values()].filter((c) => c.userId === userId);
      },
      async findCredentialById(id) {
        return creds.get(id) ?? null;
      },
      async findCredentialByIdAndUser(id, userId) {
        const c = creds.get(id);
        return c && c.userId === userId ? c : null;
      },
      async createCredential(c) {
        creds.set(c.id, c);
        return c;
      },
      async renameCredentialForUser() {
        return false;
      },
      async deleteCredentialForUser() {
        return false;
      },
      async updateCounterAndLastUsed(id, patch) {
        const c = creds.get(id);
        if (c) creds.set(id, { ...c, ...patch });
      },
      async createChallenge(ch) {
        challenges.set(ch.id, ch);
      },
      async findChallengeById(id) {
        return challenges.get(id) ?? null;
      },
      async markChallengeConsumed(id, consumedAt) {
        const ch = challenges.get(id);
        if (ch) challenges.set(id, { ...ch, consumedAt });
      },
    };

    const webauthn = {
      async generateRegistrationOptions() {
        return { challenge: "reg-ch", options: { challenge: "reg-ch" } };
      },
      async verifyRegistrationResponse() {
        return {
          verified: true,
          credential: {
            id: "cred-1",
            publicKeyBase64Url: "pub-key",
            counter: 0,
            transports: ["internal"],
            deviceType: "multiDevice",
            backedUp: true,
          },
        };
      },
      async generateAuthenticationOptions() {
        return { challenge: "auth-ch", options: { challenge: "auth-ch" } };
      },
      async verifyAuthenticationResponse() {
        return { verified: true, newCounter: 1 };
      },
    };

    const ids = { nextId: () => `ch-${++seq}` };
    const clock = { nowSeconds: () => now };

    const regStart = await executeStartPasskeyRegistration(
      { userId: "u1", userEmail: "u1@example.com", userDisplayName: "User 1" },
      { passkeyRepo, webauthn, ids, clock }
    );

    const created = await executeVerifyPasskeyRegistration(
      {
        userId: "u1",
        challengeId: regStart.challengeId,
        response: {},
      },
      { passkeyRepo, webauthn, clock }
    );
    assert.equal(created.name, "Synced Passkey");

    // Reusing consumed challenge fails
    await assert.rejects(
      () =>
        executeVerifyPasskeyRegistration(
          {
            userId: "u1",
            challengeId: regStart.challengeId,
            response: {},
          },
          { passkeyRepo, webauthn, clock }
        ),
      (err: unknown) =>
        err instanceof PasskeyDomainError &&
        err.code === "PASSKEY_CHALLENGE_INVALID"
    );

    const loginStart = await executeStartPasskeyLogin({
      passkeyRepo,
      webauthn,
      ids,
      clock,
    });
    const loginRes = await executeVerifyPasskeyLogin(
      { challengeId: loginStart.challengeId, response: { id: "cred-1" } },
      { userRepo, userRoleRepo, passkeyRepo, webauthn, clock }
    );
    assert.equal(loginRes.user.id, "u1");
    assert.equal(creds.get("cred-1")?.counter, 1);
  });
});
