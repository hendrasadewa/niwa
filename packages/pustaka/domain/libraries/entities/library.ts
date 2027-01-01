import { LibraryDomainError } from "../errors.ts";

export type LibraryVisibility = "public" | "private";
export type LibraryRole = "owner" | "member";

export interface Library {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly description: string | null;
  readonly ownerId: string;
  readonly ownerName: string;
  readonly visibility: LibraryVisibility;
  readonly createdAt: number;
  readonly updatedAt: number;
}

export interface LibraryMember {
  readonly id: string;
  readonly libraryId: string;
  readonly userId: string;
  readonly username: string;
  readonly joinedAt: number;
}

export interface LibraryInvite {
  readonly id: string;
  readonly libraryId: string;
  readonly code: string;
  readonly createdBy: string;
  readonly maxUses: number | null;
  readonly usesCount: number;
  readonly expiresAt: number | null;
  readonly revokedAt: number | null;
  readonly createdAt: number;
}

export function createLibrary(input: {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly description?: string | null;
  readonly ownerId: string;
  readonly ownerName: string;
  readonly visibility?: LibraryVisibility;
  readonly createdAt: number;
  readonly updatedAt?: number;
}): Library {
  return Object.freeze({
    id: input.id,
    name: input.name,
    slug: input.slug,
    description: input.description ?? null,
    ownerId: input.ownerId,
    ownerName: input.ownerName,
    visibility: input.visibility ?? "private",
    createdAt: input.createdAt,
    updatedAt: input.updatedAt ?? input.createdAt,
  });
}

export function updateLibrary(
  library: Library,
  updates: {
    readonly name?: string;
    readonly slug?: string;
    readonly description?: string | null;
    readonly visibility?: LibraryVisibility;
    readonly now: number;
  }
): Library {
  return Object.freeze({
    ...library,
    name: updates.name ?? library.name,
    slug: updates.slug ?? library.slug,
    description:
      updates.description !== undefined
        ? updates.description
        : library.description,
    visibility: updates.visibility ?? library.visibility,
    updatedAt: updates.now,
  });
}

export function assertLibraryDeletable(bookCount: number): void {
  if (bookCount > 0) {
    throw new LibraryDomainError(
      "LIBRARY_NOT_EMPTY",
      `Cannot delete library while it still contains ${bookCount} book(s). Remove all books first.`,
      { bookCount }
    );
  }
}

export function assertCanTransferOwnership(
  library: Library,
  newOwnerId: string
): void {
  if (newOwnerId === library.ownerId) {
    throw new LibraryDomainError(
      "CANNOT_TRANSFER_TO_SELF",
      "You are already the owner of this library"
    );
  }
}

export function createLibraryMember(input: {
  readonly id: string;
  readonly libraryId: string;
  readonly userId: string;
  readonly username: string;
  readonly joinedAt: number;
}): LibraryMember {
  return Object.freeze({ ...input });
}

export function assertCanLeaveLibrary(role: LibraryRole | null): void {
  if (role === "owner") {
    throw new LibraryDomainError(
      "CANNOT_LEAVE_AS_OWNER",
      "Library owner cannot leave the library. Transfer ownership first or delete the library."
    );
  }
  if (role !== "member") {
    throw new LibraryDomainError(
      "MEMBER_NOT_FOUND",
      "Member not found in this library"
    );
  }
}

export function createLibraryInvite(input: {
  readonly id: string;
  readonly libraryId: string;
  readonly code: string;
  readonly createdBy: string;
  readonly maxUses?: number | null;
  readonly usesCount?: number;
  readonly expiresAt?: number | null;
  readonly revokedAt?: number | null;
  readonly createdAt: number;
}): LibraryInvite {
  return Object.freeze({
    id: input.id,
    libraryId: input.libraryId,
    code: input.code,
    createdBy: input.createdBy,
    maxUses: input.maxUses ?? null,
    usesCount: input.usesCount ?? 0,
    expiresAt: input.expiresAt ?? null,
    revokedAt: input.revokedAt ?? null,
    createdAt: input.createdAt,
  });
}

export function evaluateInviteState(
  invite: LibraryInvite,
  now: number
):
  | { readonly active: true; readonly reason: null }
  | { readonly active: false; readonly reason: "revoked" | "expired" | "max_uses" } {
  if (invite.revokedAt !== null) {
    return { active: false, reason: "revoked" };
  }
  if (invite.expiresAt !== null && invite.expiresAt <= now) {
    return { active: false, reason: "expired" };
  }
  if (invite.maxUses !== null && invite.usesCount >= invite.maxUses) {
    return { active: false, reason: "max_uses" };
  }
  return { active: true, reason: null };
}

export function assertInviteUsable(invite: LibraryInvite, now: number): void {
  const state = evaluateInviteState(invite, now);
  if (state.active) return;
  if (state.reason === "revoked") {
    throw new LibraryDomainError(
      "INVITE_REVOKED",
      "This invite link has been revoked"
    );
  }
  if (state.reason === "expired") {
    throw new LibraryDomainError(
      "INVITE_EXPIRED",
      "This invite link has expired"
    );
  }
  throw new LibraryDomainError(
    "INVITE_MAX_USES_REACHED",
    "This invite link has reached its maximum number of uses"
  );
}
