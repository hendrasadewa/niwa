import { RbacDomainError } from "../errors.ts";

export const PROTECTED_ROLE_NAMES: ReadonlySet<string> = new Set([
  "admin",
  "member",
]);

export interface Role {
  readonly id: string;
  readonly appId: string;
  readonly name: string;
  readonly description: string;
  readonly permissionIds: readonly string[];
}

export function buildCanonicalRoleId(appId: string, roleName: string): string {
  return `${appId}:role-${roleName}`;
}

export function createRole(input: {
  readonly id?: string;
  readonly appId: string;
  readonly name: string;
  readonly description: string;
  readonly permissionIds?: readonly string[];
}): Role {
  return Object.freeze({
    id: input.id ?? buildCanonicalRoleId(input.appId, input.name),
    appId: input.appId,
    name: input.name,
    description: input.description,
    permissionIds: Object.freeze([...new Set(input.permissionIds ?? [])]),
  });
}

export function buildDefaultRolesForApp(
  appId: string,
  appName: string
): readonly Role[] {
  return Object.freeze([
    createRole({
      appId,
      name: "admin",
      description: `Administrator role for ${appName}`,
    }),
    createRole({
      appId,
      name: "member",
      description: `Default member role for ${appName}`,
    }),
  ]);
}

export function replaceRolePermissions(
  role: Role,
  permissionIds: readonly string[]
): Role {
  return Object.freeze({
    ...role,
    permissionIds: Object.freeze([...new Set(permissionIds)]),
  });
}

export function assertDeletableRole(role: Role): void {
  if (PROTECTED_ROLE_NAMES.has(role.name)) {
    throw new RbacDomainError(
      "PROTECTED_ROLE",
      `Built-in role '${role.name}' cannot be deleted`,
      { roleName: role.name }
    );
  }
}
