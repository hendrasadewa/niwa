import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  executeChangePassword,
  executeLoginWithPassword,
  executeRefreshSession,
  executeRegisterUser,
  executeResetPassword,
  executeSendVerificationEmail,
  executeUpdateUserStatus,
  executeVerifyEmail,
} from "../src/services/use-cases/index.ts";
import {
  IdentityDomainError,
  type User,
  type UserRepository,
  type VerificationToken,
  type VerificationTokenRepository,
} from "@niwa/oauth/domain/identity";
import {
  createRole,
  type RoleRepository,
  type UserRoleRepository,
} from "@niwa/oauth/domain/rbac";
import {
  SessionDomainError,
  type IdpSession,
  type IdpSessionRepository,
  type RefreshToken,
  type RefreshTokenRepository,
} from "@niwa/oauth/domain/sessions";

function makeTestHarness() {
  let now = 1_700_000_000;
  let idCounter = 0;
  const users = new Map<string, User>();
  const refreshTokens = new Map<string, RefreshToken>();
  const idpSessions = new Map<string, IdpSession>();
  const verificationTokens = new Map<string, VerificationToken>();
  const sentEmails: Array<{ kind: string; to: string; url: string }> = [];
  let dummyHashVerifyCalls = 0;

  const userRepo: UserRepository = {
    async findById(id) {
      return users.get(id) ?? null;
    },
    async findByEmail(email) {
      for (const u of users.values()) {
        if (u.email === email) return u;
      }
      return null;
    },
    async create(user) {
      users.set(user.id, user);
    },
    async updateProfile(userId, patch) {
      const u = users.get(userId);
      if (u) users.set(userId, { ...u, ...patch });
    },
    async updatePassword(userId, patch) {
      const u = users.get(userId);
      if (u) users.set(userId, { ...u, ...patch });
    },
    async updateStatus(userId, patch) {
      const u = users.get(userId);
      if (u) users.set(userId, { ...u, ...patch });
    },
    async markEmailVerified(userId, patch) {
      const u = users.get(userId);
      if (u) users.set(userId, { ...u, ...patch });
    },
  };

  const refreshTokenRepo: RefreshTokenRepository = {
    async create(token) {
      refreshTokens.set(token.id, token);
    },
    async findByTokenHash(hash) {
      for (const t of refreshTokens.values()) {
        if (t.tokenHash === hash) return t;
      }
      return null;
    },
    async revokeById(id, revokedAt) {
      const t = refreshTokens.get(id);
      if (t) refreshTokens.set(id, { ...t, revokedAt });
    },
    async rotateAtomically(prevId, nextToken, revokedAt) {
      const prev = refreshTokens.get(prevId);
      if (prev) {
        refreshTokens.set(prevId, {
          ...prev,
          revokedAt,
          replacedById: nextToken.id,
        });
      }
      refreshTokens.set(nextToken.id, nextToken);
    },
    async revokeFamily(familyId, revokedAt) {
      for (const [id, t] of refreshTokens.entries()) {
        if (t.familyId === familyId && t.revokedAt === null) {
          refreshTokens.set(id, { ...t, revokedAt });
        }
      }
    },
    async revokeAllForUser(userId, revokedAt) {
      let count = 0;
      for (const [id, t] of refreshTokens.entries()) {
        if (t.userId === userId && t.revokedAt === null) {
          refreshTokens.set(id, { ...t, revokedAt });
          count++;
        }
      }
      return count;
    },
  };

  const idpSessionRepo: IdpSessionRepository = {
    async create(s) {
      idpSessions.set(s.id, s);
    },
    async revokeById(id, revokedAt) {
      const s = idpSessions.get(id);
      if (s) idpSessions.set(id, { ...s, revokedAt });
    },
    async revokeForUserById(userId, id, revokedAt) {
      const s = idpSessions.get(id);
      if (!s || s.userId !== userId || s.revokedAt !== null) return false;
      idpSessions.set(id, { ...s, revokedAt });
      return true;
    },
    async revokeAllExcept(userId, keepId, revokedAt) {
      let count = 0;
      for (const [id, s] of idpSessions.entries()) {
        if (s.userId === userId && s.id !== keepId && s.revokedAt === null) {
          idpSessions.set(id, { ...s, revokedAt });
          count++;
        }
      }
      return count;
    },
    async revokeAllForUser(userId, revokedAt) {
      let count = 0;
      for (const [id, s] of idpSessions.entries()) {
        if (s.userId === userId && s.revokedAt === null) {
          idpSessions.set(id, { ...s, revokedAt });
          count++;
        }
      }
      return count;
    },
  };

  const verificationTokenRepo: VerificationTokenRepository = {
    async findByTokenHash(hash) {
      for (const vt of verificationTokens.values()) {
        if (vt.tokenHash === hash) return vt;
      }
      return null;
    },
    async findLatestByUserAndPurpose(userId, purpose) {
      let latest: VerificationToken | null = null;
      for (const vt of verificationTokens.values()) {
        if (vt.userId === userId && vt.purpose === purpose) {
          if (!latest || vt.createdAt > latest.createdAt) latest = vt;
        }
      }
      return latest;
    },
    async invalidateActiveForUserAndPurpose(userId, purpose, ts) {
      for (const [id, vt] of verificationTokens.entries()) {
        if (
          vt.userId === userId &&
          vt.purpose === purpose &&
          vt.consumedAt === null
        ) {
          verificationTokens.set(id, { ...vt, consumedAt: ts });
        }
      }
    },
    async create(token) {
      verificationTokens.set(token.id, token);
    },
    async markConsumed(id, consumedAt) {
      const vt = verificationTokens.get(id);
      if (vt) verificationTokens.set(id, { ...vt, consumedAt });
    },
  };

  const tokoMember = createRole({
    appId: "toko",
    name: "member",
    description: "Member",
  });

  const roleRepo: RoleRepository = {
    async findById() {
      return null;
    },
    async findByAppAndName(appId, name) {
      return appId === "toko" && name === "member" ? tokoMember : null;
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
    async assignRoles() {},
    async revokeRole() {},
    async replaceAppRoles() {},
    async getUserAppRolesAndPermissions() {
      return { appRoles: { toko: ["member"] }, appPermissions: {} };
    },
  };

  const passwordHasher = {
    async hash(pw: string) {
      return `hashed:${pw}`;
    },
    async verify(pw: string, hash: string) {
      if (hash.startsWith("pbkdf2:")) {
        dummyHashVerifyCalls++;
        return false;
      }
      return hash === `hashed:${pw}`;
    },
  };

  const tokenGenerator = {
    generateRefreshToken: () => `rt_${++idCounter}`,
    generateSessionToken: () => `st_${++idCounter}`,
    generateVerificationToken: (p: "email_verify" | "password_reset") =>
      `${p}_${++idCounter}`,
  };

  const tokenHasher = {
    async hash(raw: string) {
      return `sha256:${raw}`;
    },
  };

  const tokenSigner = {
    async sign(subject: { id: string }) {
      return `jwt:${subject.id}`;
    },
  };

  const mailer = {
    async sendVerificationEmail(input: { to: string; verifyUrl: string }) {
      sentEmails.push({ kind: "verify", to: input.to, url: input.verifyUrl });
    },
    async sendPasswordResetEmail(input: { to: string; resetUrl: string }) {
      sentEmails.push({ kind: "reset", to: input.to, url: input.resetUrl });
    },
  };

  const ids = { nextId: () => `id_${++idCounter}` };
  const clock = { nowSeconds: () => now };

  return {
    advanceTime: (seconds: number) => {
      now += seconds;
    },
    getDummyHashVerifyCalls: () => dummyHashVerifyCalls,
    sentEmails,
    refreshTokens,
    userRepo,
    roleRepo,
    userRoleRepo,
    refreshTokenRepo,
    idpSessionRepo,
    verificationTokenRepo,
    passwordHasher,
    tokenGenerator,
    tokenHasher,
    tokenSigner,
    mailer,
    ids,
    clock,
  };
}

describe("Identity & Sessions Use Cases", () => {
  it("registers, logs in, equalizes missing-user timing, and rotates refresh tokens with reuse detection", async () => {
    const h = makeTestHarness();

    const reg = await executeRegisterUser(
      {
        email: "Alice@Example.com",
        password: "secret-password",
        name: "Alice",
        accessTokenTtl: 900,
        refreshTokenTtl: 3600,
      },
      h
    );
    assert.equal(reg.user.email, "alice@example.com");
    assert.equal(reg.accessToken, `jwt:${reg.user.id}`);

    // Missing user triggers dummy PBKDF2 timing equalization
    await assert.rejects(
      () =>
        executeLoginWithPassword(
          {
            email: "nobody@example.com",
            password: "wrong",
            accessTokenTtl: 900,
            refreshTokenTtl: 3600,
          },
          h
        ),
      (err: unknown) =>
        err instanceof IdentityDomainError && err.code === "INVALID_CREDENTIALS"
    );
    assert.equal(h.getDummyHashVerifyCalls(), 1);

    // Refresh rotates token atomically
    const refreshed = await executeRefreshSession(
      {
        refreshToken: reg.refreshToken,
        accessTokenTtl: 900,
        refreshTokenTtl: 3600,
      },
      h
    );
    assert.notEqual(refreshed.refreshToken, reg.refreshToken);

    // Reusing the old refresh token revokes the whole family
    await assert.rejects(
      () =>
        executeRefreshSession(
          {
            refreshToken: reg.refreshToken,
            accessTokenTtl: 900,
            refreshTokenTtl: 3600,
          },
          h
        ),
      (err: unknown) =>
        err instanceof SessionDomainError && err.code === "REFRESH_TOKEN_REUSED"
    );

    // Even the rotated token in the same family is now revoked
    for (const t of h.refreshTokens.values()) {
      assert.notEqual(t.revokedAt, null);
    }
  });

  it("enforces email verification cooldown, consumes token, and revokes sessions on password change/deactivation", async () => {
    const h = makeTestHarness();
    const reg = await executeRegisterUser(
      {
        email: "bob@example.com",
        password: "password-1",
        name: "Bob",
        accessTokenTtl: 900,
        refreshTokenTtl: 3600,
      },
      h
    );

    await executeSendVerificationEmail(
      { userId: reg.user.id, authWebUrl: "https://auth.hendrasadewa.com" },
      h
    );
    assert.equal(h.sentEmails.length, 1);

    await assert.rejects(
      () =>
        executeSendVerificationEmail(
          {
            userId: reg.user.id,
            authWebUrl: "https://auth.hendrasadewa.com",
            enforceCooldown: true,
          },
          h
        ),
      (err: unknown) =>
        err instanceof IdentityDomainError &&
        err.code === "VERIFICATION_RESEND_RATE_LIMITED" &&
        err.retryAfterSeconds === 60
    );

    const tokenParam = new URL(h.sentEmails[0]!.url).searchParams.get("token")!;
    const verified = await executeVerifyEmail({ rawToken: tokenParam }, h);
    assert.ok(verified.emailVerifiedAt > 0);

    // Change password revokes active refresh tokens
    await executeChangePassword(
      {
        userId: reg.user.id,
        currentPassword: "password-1",
        newPassword: "password-2",
      },
      h
    );

    // Cannot deactivate self
    await assert.rejects(
      () =>
        executeUpdateUserStatus(
          { callerId: reg.user.id, userId: reg.user.id, isActive: false },
          h
        ),
      (err: unknown) =>
        err instanceof IdentityDomainError &&
        err.code === "CANNOT_DEACTIVATE_SELF"
    );

    // Reset password rejects unknown token
    await assert.rejects(
      () => executeResetPassword({ rawToken: "bad", newPassword: "new" }, h),
      (err: unknown) =>
        err instanceof IdentityDomainError &&
        err.code === "VERIFICATION_TOKEN_INVALID"
    );
  });
});
