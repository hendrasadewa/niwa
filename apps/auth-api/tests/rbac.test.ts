import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ApplicationError,
  executeCreateApp,
  executeCreatePermission,
  executeCreateRole,
  executeDeleteRole,
  executeRevokeUserRole,
  executeSetUserAppRoles,
  executeUpdateApp,
  executeUpdateRolePermissions,
} from "../src/services/use-cases/index.ts";
import {
  assertDeletableRole,
  createPermission,
  createRegisteredApp,
  createRole,
  isPlatformAdmin,
  isUserAdmin,
  RbacDomainError,
  resolvePublicRegistrationRoleNames,
  type AppRepository,
  type Permission,
  type PermissionRepository,
  type RegisteredApp,
  type Role,
  type RoleRepository,
  type UserRoleRepository,
} from "@niwa/oauth/domain/rbac";

function makeInMemoryRbacRepos() {
  const apps = new Map<string, RegisteredApp>();
  const roles = new Map<string, Role>();
  const permissions = new Map<string, Permission>();
  const userRoles = new Map<string, Map<string, Set<string>>>();

  const appRepo: AppRepository = {
    async findById(id) {
      return apps.get(id) ?? null;
    },
    async save(app) {
      apps.set(app.id, app);
    },
  };

  const roleRepo: RoleRepository = {
    async findById(id) {
      return roles.get(id) ?? null;
    },
    async findByAppAndName(appId, name) {
      for (const r of roles.values()) {
        if (r.appId === appId && r.name === name) return r;
      }
      return null;
    },
    async findByAppAndNames(appId, names) {
      const set = new Set(names);
      return [...roles.values()].filter(
        (r) => r.appId === appId && set.has(r.name)
      );
    },
    async save(role) {
      roles.set(role.id, role);
    },
    async saveManyIgnoreConflicts(list) {
      for (const r of list) {
        if (!roles.has(r.id)) roles.set(r.id, r);
      }
    },
    async replacePermissions(roleId, permissionIds) {
      const existing = roles.get(roleId);
      if (existing) {
        roles.set(roleId, { ...existing, permissionIds: [...permissionIds] });
      }
    },
    async deleteById(id) {
      roles.delete(id);
    },
  };

  const permissionRepo: PermissionRepository = {
    async findById(id) {
      return permissions.get(id) ?? null;
    },
    async findByAppAndSlug(appId, slug) {
      for (const p of permissions.values()) {
        if (p.appId === appId && p.slug === slug) return p;
      }
      return null;
    },
    async findByAppAndSlugs(appId, slugs) {
      const set = new Set(slugs);
      return [...permissions.values()].filter(
        (p) => p.appId === appId && set.has(p.slug)
      );
    },
    async save(perm) {
      permissions.set(perm.id, perm);
    },
    async deleteById(id) {
      permissions.delete(id);
    },
  };

  const userRoleRepo: UserRoleRepository = {
    async assignRoles(assignments) {
      for (const a of assignments) {
        let byApp = userRoles.get(a.userId);
        if (!byApp) {
          byApp = new Map();
          userRoles.set(a.userId, byApp);
        }
        let set = byApp.get(a.appId);
        if (!set) {
          set = new Set();
          byApp.set(a.appId, set);
        }
        set.add(a.roleId);
      }
    },
    async revokeRole(userId, appId, roleId) {
      userRoles.get(userId)?.get(appId)?.delete(roleId);
    },
    async replaceAppRoles(userId, appId, roleIds) {
      let byApp = userRoles.get(userId);
      if (!byApp) {
        byApp = new Map();
        userRoles.set(userId, byApp);
      }
      byApp.set(appId, new Set(roleIds));
    },
    async getUserAppRolesAndPermissions(userId) {
      const appRoles: Record<string, string[]> = {};
      const appPermissions: Record<string, string[]> = {};
      const byApp = userRoles.get(userId);
      if (byApp) {
        for (const [appId, roleIdSet] of byApp.entries()) {
          const names: string[] = [];
          const slugs = new Set<string>();
          for (const roleId of roleIdSet) {
            const role = roles.get(roleId);
            if (!role) continue;
            names.push(role.name);
            for (const pid of role.permissionIds) {
              const perm = permissions.get(pid);
              if (perm) slugs.add(perm.slug);
            }
          }
          if (names.length > 0) appRoles[appId] = names;
          if (slugs.size > 0) appPermissions[appId] = [...slugs];
        }
      }
      return { appRoles, appPermissions };
    },
  };

  return { appRepo, roleRepo, permissionRepo, userRoleRepo, apps, roles };
}

describe("RBAC Domain & Use Cases", () => {
  it("protects built-in admin and member roles from deletion", () => {
    const adminRole = createRole({
      appId: "toko",
      name: "admin",
      description: "Admin",
    });
    const customRole = createRole({
      appId: "toko",
      name: "seller",
      description: "Seller",
    });
    assert.throws(
      () => assertDeletableRole(adminRole),
      (err: unknown) =>
        err instanceof RbacDomainError && err.code === "PROTECTED_ROLE"
    );
    assert.doesNotThrow(() => assertDeletableRole(customRole));
  });

  it("evaluates platform admin and app admin policies accurately", () => {
    assert.equal(isPlatformAdmin({ "auth-web": ["admin"] }), true);
    assert.equal(isPlatformAdmin({ toko: ["admin"] }), false);
    assert.equal(isUserAdmin({ "auth-web": ["admin"] }, "pustaka"), true);
    assert.equal(isUserAdmin({ toko: ["admin"] }, "pustaka"), false);
    assert.equal(isUserAdmin({ toko: ["admin"] }, "toko"), true);
    assert.deepEqual(resolvePublicRegistrationRoleNames("toko", "admin"), [
      "member",
    ]);
    assert.deepEqual(resolvePublicRegistrationRoleNames("toko", "seller"), [
      "member",
      "seller",
    ]);
  });

  it("creates an app with default roles and rejects duplicates", async () => {
    const { appRepo, roleRepo } = makeInMemoryRbacRepos();
    const res = await executeCreateApp(
      { id: "blog", name: "Blog", description: "Niwa Blog" },
      { appRepo, roleRepo }
    );
    assert.equal(res.app.id, "blog");
    assert.equal(res.app.defaultRoleName, "member");
    assert.equal(res.defaultRoles.length, 2);

    await assert.rejects(
      () =>
        executeCreateApp(
          { id: "blog", name: "Blog", description: "Dup" },
          { appRepo, roleRepo }
        ),
      (err: unknown) =>
        err instanceof RbacDomainError && err.code === "APP_ALREADY_EXISTS"
    );

    const updated = await executeUpdateApp(
      { appId: "blog", requireConsent: false },
      { appRepo }
    );
    assert.equal(updated.requireConsent, false);
  });

  it("creates permissions, attaches to custom role, and blocks deleting protected roles", async () => {
    const { appRepo, roleRepo, permissionRepo } = makeInMemoryRbacRepos();
    await executeCreateApp(
      { id: "toko", name: "Toko", description: "Store" },
      { appRepo, roleRepo }
    );

    const perm = await executeCreatePermission(
      { appId: "toko", slug: "orders:write", description: "Write orders" },
      { appRepo, permissionRepo }
    );
    assert.equal(perm.id, "toko:perm-orders-write");

    const { role, permissionSlugs } = await executeCreateRole(
      {
        appId: "toko",
        name: "seller",
        description: "Seller role",
        permissionSlugs: ["orders:write"],
      },
      { appRepo, roleRepo, permissionRepo }
    );
    assert.deepEqual(permissionSlugs, ["orders:write"]);

    await assert.rejects(
      () =>
        executeUpdateRolePermissions(
          { roleId: role.id, permissionSlugs: ["missing:perm"] },
          { roleRepo, permissionRepo }
        ),
      (err: unknown) =>
        err instanceof RbacDomainError && err.code === "UNKNOWN_PERMISSION_SLUGS"
    );

    await assert.rejects(
      () => executeDeleteRole({ roleId: "toko:role-admin" }, { roleRepo }),
      (err: unknown) =>
        err instanceof RbacDomainError && err.code === "PROTECTED_ROLE"
    );

    const deleted = await executeDeleteRole({ roleId: role.id }, { roleRepo });
    assert.equal(deleted.id, role.id);
  });

  it("prevents revoking own admin or removing last admin role", async () => {
    const { appRepo, roleRepo, userRoleRepo } = makeInMemoryRbacRepos();
    await appRepo.save(
      createRegisteredApp({ id: "auth-web", name: "Auth", description: "IdP" })
    );
    await roleRepo.save(
      createRole({ appId: "auth-web", name: "admin", description: "Admin" })
    );
    await roleRepo.save(
      createRole({ appId: "auth-web", name: "member", description: "Member" })
    );
    const userLookup = {
      async findById(id: string) {
        return id === "u1" ? { id: "u1", isActive: true } : null;
      },
    };

    await assert.rejects(
      () =>
        executeRevokeUserRole(
          {
            callerId: "u1",
            targetUserId: "u1",
            appId: "auth-web",
            roleName: "admin",
          },
          { userLookup, roleRepo, userRoleRepo }
        ),
      (err: unknown) =>
        err instanceof RbacDomainError && err.code === "CANNOT_REVOKE_OWN_ADMIN"
    );

    await assert.rejects(
      () =>
        executeSetUserAppRoles(
          {
            callerId: "u1",
            callerAppRoles: { "auth-web": ["admin"] },
            targetUserId: "u1",
            appId: "auth-web",
            roles: ["member"],
          },
          { userLookup, appRepo, roleRepo, userRoleRepo }
        ),
      (err: unknown) =>
        err instanceof RbacDomainError && err.code === "CANNOT_REMOVE_LAST_ADMIN"
    );

    await assert.rejects(
      () =>
        executeSetUserAppRoles(
          {
            callerId: "u1",
            callerAppRoles: { "auth-web": ["admin"] },
            targetUserId: "missing",
            appId: "auth-web",
            roles: ["member"],
          },
          { userLookup, appRepo, roleRepo, userRoleRepo }
        ),
      (err: unknown) =>
        err instanceof ApplicationError && err.code === "USER_NOT_FOUND"
    );

    const perm = createPermission({
      appId: "auth-web",
      slug: "acl:manage",
      description: "Manage ACL",
    });
    assert.equal(perm.id, "auth-web:perm-acl-manage");
  });
});
