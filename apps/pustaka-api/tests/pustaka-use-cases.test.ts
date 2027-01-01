import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CatalogDomainError,
  type Book,
  type BookRepository,
  type Bookshelf,
  type BookshelfRepository,
} from "@niwa/pustaka/domain/catalog";
import {
  LibraryDomainError,
  type Library,
  type LibraryInvite,
  type LibraryInviteRepository,
  type LibraryMember,
  type LibraryMemberRepository,
  type LibraryRepository,
} from "@niwa/pustaka/domain/libraries";
import {
  ReadingDomainError,
  type ReadingProgress,
  type ReadingProgressRepository,
} from "@niwa/pustaka/domain/reading";
import {
  executeCreateBook,
  executeCreateLibrary,
  executeCreateLibraryInvite,
  executeDeleteLibrary,
  executeJoinByInvite,
  executeLeaveLibrary,
  executeTransferOwnership,
  executeUpdateReadingProgress,
} from "../src/services/use-cases/index.ts";

function makeHarness() {
  let seq = 0;
  let now = 1_700_000_000;
  const libraries = new Map<string, Library>();
  const members = new Map<string, LibraryMember>();
  const invites = new Map<string, LibraryInvite>();
  const shelves = new Map<string, Bookshelf>();
  const books = new Map<string, Book>();
  const progress = new Map<string, ReadingProgress>();

  const libraryRepo: LibraryRepository = {
    async findById(id) {
      return libraries.get(id) ?? null;
    },
    async findBySlug(slug) {
      for (const l of libraries.values()) if (l.slug === slug) return l;
      return null;
    },
    async create(l) {
      libraries.set(l.id, l);
    },
    async update(l) {
      libraries.set(l.id, l);
    },
    async deleteById(id) {
      libraries.delete(id);
    },
    async transferOwnershipAtomic(input) {
      const lib = libraries.get(input.libraryId);
      if (lib) {
        libraries.set(lib.id, {
          ...lib,
          ownerId: input.newOwnerId,
          ownerName: input.newOwnerName,
          updatedAt: input.now,
        });
      }
      members.delete(`${input.libraryId}:${input.newOwnerId}`);
      members.set(`${input.libraryId}:${input.previousOwnerId}`, {
        id: input.previousOwnerMemberId,
        libraryId: input.libraryId,
        userId: input.previousOwnerId,
        username: input.previousOwnerName,
        joinedAt: input.now,
      });
    },
  };

  const memberRepo: LibraryMemberRepository = {
    async findByLibraryAndUser(libraryId, userId) {
      return members.get(`${libraryId}:${userId}`) ?? null;
    },
    async deleteByLibraryAndUser(libraryId, userId) {
      members.delete(`${libraryId}:${userId}`);
    },
  };

  const inviteRepo: LibraryInviteRepository = {
    async findById(id) {
      return invites.get(id) ?? null;
    },
    async findByCode(code) {
      for (const i of invites.values()) if (i.code === code) return i;
      return null;
    },
    async create(i) {
      invites.set(i.id, i);
    },
    async revoke(id, revokedAt) {
      const i = invites.get(id);
      if (i) invites.set(id, { ...i, revokedAt });
    },
    async acceptInviteAtomic(input) {
      const inv = invites.get(input.inviteId);
      if (inv) invites.set(inv.id, { ...inv, usesCount: inv.usesCount + 1 });
      members.set(
        `${input.member.libraryId}:${input.member.userId}`,
        input.member
      );
    },
  };

  const bookshelfRepo: BookshelfRepository = {
    async findById(id) {
      return shelves.get(id) ?? null;
    },
    async create(s) {
      shelves.set(s.id, s);
    },
    async update(s) {
      shelves.set(s.id, s);
    },
    async deleteById(id) {
      shelves.delete(id);
    },
  };

  const bookRepo: BookRepository = {
    async findById(id) {
      return books.get(id) ?? null;
    },
    async countByLibrary(libraryId) {
      return [...books.values()].filter((b) => b.libraryId === libraryId).length;
    },
    async create(b) {
      books.set(b.id, b);
    },
    async update(b) {
      books.set(b.id, b);
    },
    async updateLocation(id, bookshelfId) {
      const b = books.get(id);
      if (b) books.set(id, { ...b, bookshelfId });
    },
    async deleteById(id) {
      books.delete(id);
    },
  };

  const progressRepo: ReadingProgressRepository = {
    async findByUserAndBook(userId, bookId) {
      return progress.get(`${userId}:${bookId}`) ?? null;
    },
    async create(p) {
      progress.set(`${p.userId}:${p.bookId}`, p);
    },
    async update(id, lastPageRead, updatedAt) {
      for (const [k, p] of progress.entries()) {
        if (p.id === id) progress.set(k, { ...p, lastPageRead, updatedAt });
      }
    },
  };

  return {
    libraryRepo,
    memberRepo,
    inviteRepo,
    bookshelfRepo,
    bookRepo,
    progressRepo,
    codes: {
      generateShortSuffix: () => `sfx${++seq}`,
      generateInviteCode: () => `INVITE${++seq}`,
    },
    ids: { nextId: () => `id_${++seq}` },
    clock: { nowSeconds: () => now },
  };
}

describe("Pustaka Application Use Cases", () => {
  it("enforces library invite max_uses, ownership transfer, and non-empty delete guard", async () => {
    const h = makeHarness();

    const lib = await executeCreateLibrary(
      {
        name: "Home Library",
        actorId: "owner-1",
        actorUsername: "Hendra",
      },
      h
    );
    assert.equal(lib.slug, "home-library");

    const invite = await executeCreateLibraryInvite(
      { libraryId: lib.id, actorId: "owner-1", maxUses: 1 },
      h
    );

    await executeJoinByInvite(
      { code: invite.code, actorId: "member-1", actorUsername: "Annisa" },
      h
    );

    // Second join exceeds max_uses
    await assert.rejects(
      () =>
        executeJoinByInvite(
          { code: invite.code, actorId: "member-2", actorUsername: "Guest" },
          h
        ),
      (err: unknown) =>
        err instanceof LibraryDomainError &&
        err.code === "INVITE_MAX_USES_REACHED"
    );

    // Owner cannot leave
    await assert.rejects(
      () => executeLeaveLibrary({ libraryId: lib.id, actorId: "owner-1" }, h),
      (err: unknown) =>
        err instanceof LibraryDomainError &&
        err.code === "CANNOT_LEAVE_AS_OWNER"
    );

    // Add book then try to delete library
    const book = await executeCreateBook(
      {
        libraryId: lib.id,
        title: "DDD",
        author: "Evans",
        isbn: "123",
        totalPages: 200,
        actorId: "owner-1",
        actorUsername: "Hendra",
      },
      h
    );

    await assert.rejects(
      () => executeDeleteLibrary({ libraryId: lib.id, actorId: "owner-1" }, h),
      (err: unknown) =>
        err instanceof LibraryDomainError && err.code === "LIBRARY_NOT_EMPTY"
    );

    // Reading progress cannot exceed total_pages
    await assert.rejects(
      () =>
        executeUpdateReadingProgress(
          { userId: "member-1", bookId: book.id, lastPageRead: 250 },
          h
        ),
      (err: unknown) =>
        err instanceof ReadingDomainError &&
        err.code === "PROGRESS_EXCEEDS_TOTAL_PAGES"
    );

    const prog = await executeUpdateReadingProgress(
      { userId: "member-1", bookId: book.id, lastPageRead: 100 },
      h
    );
    assert.equal(prog.percentage, 50);

    // Transfer ownership to member-1
    const transferred = await executeTransferOwnership(
      {
        libraryId: lib.id,
        newOwnerId: "member-1",
        actorId: "owner-1",
        actorUsername: "Hendra",
      },
      h
    );
    assert.equal(transferred.ownerId, "member-1");

    // Verify book owner_name required when ownerId === null
    await assert.rejects(
      () =>
        executeCreateBook(
          {
            libraryId: lib.id,
            title: "Other",
            author: "A",
            isbn: "456",
            totalPages: 100,
            ownerId: null,
            actorId: "member-1",
            actorUsername: "Annisa",
          },
          h
        ),
      (err: unknown) =>
        err instanceof CatalogDomainError && err.code === "OWNER_NAME_REQUIRED"
    );
  });
});
