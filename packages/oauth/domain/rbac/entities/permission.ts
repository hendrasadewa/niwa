export interface Permission {
  readonly id: string;
  readonly appId: string;
  readonly slug: string;
  readonly description: string;
}

export function buildCanonicalPermissionId(
  appId: string,
  slug: string
): string {
  return `${appId}:perm-${slug.replace(/[^a-z0-9]+/g, "-")}`;
}

export function createPermission(input: {
  readonly id?: string;
  readonly appId: string;
  readonly slug: string;
  readonly description: string;
}): Permission {
  return Object.freeze({
    id: input.id ?? buildCanonicalPermissionId(input.appId, input.slug),
    appId: input.appId,
    slug: input.slug,
    description: input.description,
  });
}
