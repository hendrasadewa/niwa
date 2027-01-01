import {
  executeCreateLibrary,
  executeDeleteLibrary,
  executeLeaveLibrary,
  executeRemoveMember,
  executeTransferOwnership,
  executeUpdateLibrary,
} from "@niwa/pustaka/application";
import type { Library } from "@niwa/pustaka/domain/libraries";
import type { LibraryScope, LibraryVisibility } from "@niwa/pustaka-validators";
import {
  createDrizzleBookRepository,
  createDrizzleLibraryMemberRepository,
  createDrizzleLibraryRepository,
  pustakaClock,
  pustakaCodes,
  pustakaIds,
} from "../adapters/pustaka-repositories";
import { LibraryErrors } from "../errors/library";
import { mapPustakaDomainError } from "../errors/map-domain-error";
import type { BookRepo } from "../repositories/books";
import type { LibraryRecord, LibraryRepo } from "../repositories/libraries";
import type {
  LibraryMemberRecord,
  LibraryMemberRepo,
} from "../repositories/library-members";
import type { AuthUser } from "../types/auth";
import type { LibraryRole, LibraryWithMeta } from "../types/library";
import { createLibraryAccess } from "./library-access";

export type LibraryServiceDeps = {
  libraryRepo: LibraryRepo;
  libraryMemberRepo: LibraryMemberRepo;
  bookRepo: BookRepo;
};

function toLibraryWithMeta(
  record: LibraryRecord,
  role: LibraryRole | null,
  counts: { bookCount: number; bookshelfCount: number; memberCount: number }
): LibraryWithMeta {
  return {
    id: record.id,
    name: record.name,
    slug: record.slug,
    description: record.description,
    owner_id: record.owner_id,
    owner_name: record.owner_name,
    visibility: record.visibility as LibraryVisibility,
    created_at: record.created_at,
    updated_at: record.updated_at,
    role,
    book_count: counts.bookCount,
    bookshelf_count: counts.bookshelfCount,
    member_count: counts.memberCount,
  };
}

function toLibraryWithMetaFromDomain(
  lib: Library,
  role: LibraryRole | null,
  counts: { bookCount: number; bookshelfCount: number; memberCount: number }
): LibraryWithMeta {
  return {
    id: lib.id,
    name: lib.name,
    slug: lib.slug,
    description: lib.description,
    owner_id: lib.ownerId,
    owner_name: lib.ownerName,
    visibility: lib.visibility,
    created_at: lib.createdAt,
    updated_at: lib.updatedAt,
    role,
    book_count: counts.bookCount,
    bookshelf_count: counts.bookshelfCount,
    member_count: counts.memberCount,
  };
}

export function createLibraryService({
  libraryRepo,
  libraryMemberRepo,
  bookRepo,
}: LibraryServiceDeps) {
  const access = createLibraryAccess({ libraryRepo, libraryMemberRepo });
  const domainLibraryRepo = createDrizzleLibraryRepository(libraryRepo);
  const domainMemberRepo =
    createDrizzleLibraryMemberRepository(libraryMemberRepo);
  const domainBookRepo = createDrizzleBookRepository(bookRepo);

  return {
    // CQRS-Lite direct read
    async listLibraries(
      actor: AuthUser | null,
      filters: { scope?: LibraryScope; search?: string }
    ): Promise<LibraryWithMeta[]> {
      const viewerId = actor?.id ?? null;
      const memberLibraryIds = await access.getMemberLibraryIds(viewerId);
      const memberSet = new Set(memberLibraryIds);

      const effectiveScope: LibraryScope =
        filters.scope ?? (viewerId ? "mine" : "public");

      let records: LibraryRecord[];
      if (effectiveScope === "public") {
        records = await libraryRepo.listPublic(filters.search);
      } else if (effectiveScope === "mine") {
        records = viewerId
          ? await libraryRepo.listMine(
              viewerId,
              memberLibraryIds,
              filters.search
            )
          : [];
      } else {
        records = await libraryRepo.listAccessible(
          viewerId,
          memberLibraryIds,
          filters.search
        );
      }

      const counts = await libraryRepo.getCountsByLibraryIds(
        records.map((item) => item.id)
      );

      return records.map((record) => {
        const role: LibraryRole | null =
          viewerId && record.owner_id === viewerId
            ? "owner"
            : memberSet.has(record.id)
              ? "member"
              : null;

        return toLibraryWithMeta(record, role, {
          bookCount: counts.bookCounts.get(record.id) ?? 0,
          bookshelfCount: counts.bookshelfCounts.get(record.id) ?? 0,
          memberCount: counts.memberCounts.get(record.id) ?? 0,
        });
      });
    },

    // CQRS-Lite direct read
    async getLibrary(
      identifier: string,
      actor: AuthUser | null
    ): Promise<LibraryWithMeta> {
      const { library, role } = await access.assertCanViewLibraryByIdOrSlug(
        identifier,
        actor?.id ?? null
      );

      const counts = await libraryRepo.getCountsByLibraryIds([library.id]);

      return toLibraryWithMeta(library, role, {
        bookCount: counts.bookCounts.get(library.id) ?? 0,
        bookshelfCount: counts.bookshelfCounts.get(library.id) ?? 0,
        memberCount: counts.memberCounts.get(library.id) ?? 0,
      });
    },

    async createLibrary(
      input: {
        name: string;
        slug?: string;
        description?: string | null;
        visibility?: LibraryVisibility;
      },
      actor: AuthUser
    ): Promise<LibraryWithMeta> {
      try {
        const created = await executeCreateLibrary(
          {
            name: input.name,
            slug: input.slug,
            description: input.description,
            visibility: input.visibility,
            actorId: actor.id,
            actorUsername: actor.username,
          },
          {
            libraryRepo: domainLibraryRepo,
            codes: pustakaCodes,
            ids: pustakaIds,
            clock: pustakaClock,
          }
        );

        return toLibraryWithMetaFromDomain(created, "owner", {
          bookCount: 0,
          bookshelfCount: 0,
          memberCount: 0,
        });
      } catch (err) {
        mapPustakaDomainError(err);
      }
    },

    async updateLibrary(
      libraryId: string,
      updates: {
        name?: string;
        slug?: string;
        description?: string | null;
        visibility?: LibraryVisibility;
      },
      actor: AuthUser
    ): Promise<LibraryWithMeta> {
      let updated: Library;
      try {
        updated = await executeUpdateLibrary(
          {
            libraryId,
            actorId: actor.id,
            ...updates,
          },
          {
            libraryRepo: domainLibraryRepo,
            memberRepo: domainMemberRepo,
            clock: pustakaClock,
          }
        );
      } catch (err) {
        mapPustakaDomainError(err);
      }

      const counts = await libraryRepo.getCountsByLibraryIds([updated.id]);
      return toLibraryWithMetaFromDomain(updated, "owner", {
        bookCount: counts.bookCounts.get(updated.id) ?? 0,
        bookshelfCount: counts.bookshelfCounts.get(updated.id) ?? 0,
        memberCount: counts.memberCounts.get(updated.id) ?? 0,
      });
    },

    async deleteLibrary(
      libraryId: string,
      actor: AuthUser
    ): Promise<{ id: string }> {
      try {
        return await executeDeleteLibrary(
          { libraryId, actorId: actor.id },
          {
            libraryRepo: domainLibraryRepo,
            memberRepo: domainMemberRepo,
            bookRepo: domainBookRepo,
          }
        );
      } catch (err) {
        mapPustakaDomainError(err);
      }
    },

    async transferOwnership(
      libraryId: string,
      newOwnerId: string,
      actor: AuthUser
    ): Promise<LibraryWithMeta> {
      let updated: Library;
      try {
        updated = await executeTransferOwnership(
          {
            libraryId,
            newOwnerId,
            actorId: actor.id,
            actorUsername: actor.username,
          },
          {
            libraryRepo: domainLibraryRepo,
            memberRepo: domainMemberRepo,
            ids: pustakaIds,
            clock: pustakaClock,
          }
        );
      } catch (err) {
        mapPustakaDomainError(err);
      }

      const counts = await libraryRepo.getCountsByLibraryIds([updated.id]);
      return toLibraryWithMetaFromDomain(updated, "member", {
        bookCount: counts.bookCounts.get(updated.id) ?? 0,
        bookshelfCount: counts.bookshelfCounts.get(updated.id) ?? 0,
        memberCount: counts.memberCounts.get(updated.id) ?? 0,
      });
    },

    // CQRS-Lite direct read
    async listMembers(
      libraryId: string,
      actor: AuthUser
    ): Promise<{
      owner: { user_id: string; username: string };
      members: LibraryMemberRecord[];
    }> {
      const { library, role } = await access.assertCanViewLibraryById(
        libraryId,
        actor.id
      );

      if (role === null) {
        throw LibraryErrors.libraryForbidden(
          "Only library owners and members can view the member list"
        );
      }

      const members = await libraryMemberRepo.listByLibrary(library.id);
      return {
        owner: {
          user_id: library.owner_id,
          username: library.owner_name,
        },
        members,
      };
    },

    async removeMember(
      libraryId: string,
      memberUserId: string,
      actor: AuthUser
    ): Promise<{ user_id: string }> {
      try {
        const res = await executeRemoveMember(
          { libraryId, memberUserId, actorId: actor.id },
          {
            libraryRepo: domainLibraryRepo,
            memberRepo: domainMemberRepo,
          }
        );
        return { user_id: res.userId };
      } catch (err) {
        mapPustakaDomainError(err);
      }
    },

    async leaveLibrary(
      libraryId: string,
      actor: AuthUser
    ): Promise<{ library_id: string }> {
      try {
        const res = await executeLeaveLibrary(
          { libraryId, actorId: actor.id },
          {
            libraryRepo: domainLibraryRepo,
            memberRepo: domainMemberRepo,
          }
        );
        return { library_id: res.libraryId };
      } catch (err) {
        mapPustakaDomainError(err);
      }
    },
  };
}

export type LibraryService = ReturnType<typeof createLibraryService>;
