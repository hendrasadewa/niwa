import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertDeletableRole,
  createPermission,
  createRole,
  isPlatformAdmin,
  isUserAdmin,
  RbacDomainError,
  resolvePublicRegistrationRoleNames,
} from "../domain/rbac/index.ts";

describe("RBAC Domain", () => {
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

    const perm = createPermission({
      appId: "auth-web",
      slug: "acl:manage",
      description: "Manage ACL",
    });
    assert.equal(perm.id, "auth-web:perm-acl-manage");
  });
});
