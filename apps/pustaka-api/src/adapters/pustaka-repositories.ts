import {
  createBook,
  createBookshelf,
  type BookRepository,
  type BookshelfRepository,
} from "@niwa/pustaka/domain/catalog";
import {
  createLibrary,
  createLibraryInvite,
  createLibraryMember,
  type LibraryInviteRepository,
  type LibraryMemberRepository,
  type LibraryRepository,
  type LibraryVisibility,
} from "@niwa/pustaka/domain/libraries";
import {
  createReadingListItem,
  createReadingProgress,
  type BookReviewRepository,
  type ReadingListRepository,
  type ReadingProgressRepository,
} from "@niwa/pustaka/domain/reading";
import type {
  ClockPort,
  CodeGeneratorPort,
  CoverStoragePort,
  IdGeneratorPort,
} from "@niwa/pustaka/domain/shared";
import type { BookRepo } from "../repositories/books";
import type { BookshelfRepo } from "../repositories/bookshelves";
import type { CoverStorageRepo } from "../repositories/cover-storage";
import type { LibraryRepo } from "../repositories/libraries";
import type { LibraryInviteRepo } from "../repositories/library-invites";
import type { LibraryMemberRepo } from "../repositories/library-members";
import type { ReadingListRepo } from "../repositories/reading-lists";
import type { ReadingProgressRepo } from "../repositories/reading-progress";
import type { ReviewRepo } from "../repositories/reviews";
import { generateInviteCode, generateShortSuffix } from "../utils/library";

export const pustakaClock: ClockPort = {
  nowSeconds: () => Math.floor(Date.now() / 1000),
};

export const pustakaIds: IdGeneratorPort = {
  nextId: () => crypto.randomUUID(),
};

export const pustakaCodes: CodeGeneratorPort = {
  generateShortSuffix,
  generateInviteCode,
};

export function createCoverStorageAdapter(
  repo: CoverStorageRepo
): CoverStoragePort {
  return {
    delete: (key) => repo.delete(key),
  };
}

export function createDrizzleLibraryRepository(
  repo: LibraryRepo
): LibraryRepository {
  return {
    async findById(id) {
      const row = await repo.findById(id);
      if (!row) return null;
      return createLibrary({
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description,
        ownerId: row.owner_id,
        ownerName: row.owner_name,
        visibility: row.visibility as LibraryVisibility,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      });
    },
    async findBySlug(slug) {
      const row = await repo.findBySlug(slug);
      if (!row) return null;
      return createLibrary({
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description,
        ownerId: row.owner_id,
        ownerName: row.owner_name,
        visibility: row.visibility as LibraryVisibility,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      });
    },
    async create(lib) {
      await repo.create({
        id: lib.id,
        name: lib.name,
        slug: lib.slug,
        description: lib.description,
        owner_id: lib.ownerId,
        owner_name: lib.ownerName,
        visibility: lib.visibility,
        created_at: lib.createdAt,
        updated_at: lib.updatedAt,
      });
    },
    async update(lib) {
      await repo.update(lib.id, {
        name: lib.name,
        slug: lib.slug,
        description: lib.description,
        visibility: lib.visibility,
        updated_at: lib.updatedAt,
      });
    },
    async deleteById(id) {
      await repo.deleteById(id);
    },
    async transferOwnershipAtomic(input) {
      await repo.transferOwnershipAtomic(input);
    },
  };
}

export function createDrizzleLibraryMemberRepository(
  repo: LibraryMemberRepo
): LibraryMemberRepository {
  return {
    async findByLibraryAndUser(libraryId, userId) {
      const row = await repo.findByLibraryAndUser(libraryId, userId);
      if (!row) return null;
      return createLibraryMember({
        id: row.id,
        libraryId: row.library_id,
        userId: row.user_id,
        username: row.username,
        joinedAt: row.joined_at,
      });
    },
    async deleteByLibraryAndUser(libraryId, userId) {
      await repo.deleteByLibraryAndUser(libraryId, userId);
    },
  };
}

export function createDrizzleLibraryInviteRepository(
  repo: LibraryInviteRepo
): LibraryInviteRepository {
  return {
    async findById(id) {
      const row = await repo.findById(id);
      if (!row) return null;
      return createLibraryInvite({
        id: row.id,
        libraryId: row.library_id,
        code: row.code,
        createdBy: row.created_by,
        maxUses: row.max_uses,
        usesCount: row.uses_count,
        expiresAt: row.expires_at,
        revokedAt: row.revoked_at,
        createdAt: row.created_at,
      });
    },
    async findByCode(code) {
      const row = await repo.findByCode(code);
      if (!row) return null;
      return createLibraryInvite({
        id: row.id,
        libraryId: row.library_id,
        code: row.code,
        createdBy: row.created_by,
        maxUses: row.max_uses,
        usesCount: row.uses_count,
        expiresAt: row.expires_at,
        revokedAt: row.revoked_at,
        createdAt: row.created_at,
      });
    },
    async create(inv) {
      await repo.create({
        id: inv.id,
        library_id: inv.libraryId,
        code: inv.code,
        created_by: inv.createdBy,
        max_uses: inv.maxUses,
        uses_count: inv.usesCount,
        expires_at: inv.expiresAt,
        revoked_at: inv.revokedAt,
        created_at: inv.createdAt,
      });
    },
    async revoke(id, revokedAt) {
      await repo.revoke(id, revokedAt);
    },
    async acceptInviteAtomic(input) {
      await repo.acceptInviteAtomic({
        inviteId: input.inviteId,
        member: {
          id: input.member.id,
          library_id: input.member.libraryId,
          user_id: input.member.userId,
          username: input.member.username,
          joined_at: input.member.joinedAt,
        },
      });
    },
  };
}

export function createDrizzleBookshelfRepository(
  repo: BookshelfRepo
): BookshelfRepository {
  return {
    async findById(id) {
      const row = await repo.findById(id);
      if (!row) return null;
      return createBookshelf({
        id: row.id,
        libraryId: row.library_id,
        name: row.name,
        location: row.location,
        createdAt: row.created_at,
      });
    },
    async create(shelf) {
      await repo.create({
        id: shelf.id,
        library_id: shelf.libraryId,
        name: shelf.name,
        location: shelf.location,
        created_at: shelf.createdAt,
      });
    },
    async update(shelf) {
      await repo.update(shelf.id, {
        name: shelf.name,
        location: shelf.location,
      });
    },
    async deleteById(id) {
      await repo.deleteById(id);
    },
  };
}

export function createDrizzleBookRepository(repo: BookRepo): BookRepository {
  return {
    async findById(id) {
      const row = await repo.findById(id);
      if (!row) return null;
      return createBook({
        id: row.id,
        libraryId: row.library_id,
        title: row.title,
        author: row.author,
        isbn: row.isbn,
        totalPages: row.total_pages,
        coverImageKey: row.cover_image_key,
        bookshelfId: row.bookshelf_id,
        ownerId: row.owner_id,
        ownerName: row.owner_name,
        createdAt: row.created_at,
      });
    },
    async countByLibrary(libraryId) {
      return repo.countByLibrary(libraryId);
    },
    async create(book) {
      await repo.create({
        id: book.id,
        library_id: book.libraryId,
        title: book.title,
        author: book.author,
        isbn: book.isbn,
        total_pages: book.totalPages,
        cover_image_key: book.coverImageKey,
        bookshelf_id: book.bookshelfId,
        owner_id: book.ownerId,
        owner_name: book.ownerName,
        created_at: book.createdAt,
      });
    },
    async update(book) {
      await repo.update(book.id, {
        title: book.title,
        author: book.author,
        isbn: book.isbn,
        total_pages: book.totalPages,
        bookshelf_id: book.bookshelfId,
        owner_id: book.ownerId,
        owner_name: book.ownerName,
      });
    },
    async updateLocation(id, bookshelfId) {
      await repo.updateLocation(id, bookshelfId);
    },
    async deleteById(id) {
      await repo.deleteById(id);
    },
  };
}

export function createDrizzleReadingListRepository(
  repo: ReadingListRepo
): ReadingListRepository {
  return {
    async findByUserAndBook(userId, bookId) {
      const row = await repo.findByUserAndBook(userId, bookId);
      if (!row) return null;
      return createReadingListItem({
        id: row.id,
        userId: row.user_id,
        bookId: row.book_id,
        status: row.status,
        updatedAt: row.updated_at,
      });
    },
    async create(item) {
      await repo.create({
        id: item.id,
        user_id: item.userId,
        book_id: item.bookId,
        status: item.status,
        updated_at: item.updatedAt,
      });
    },
    async updateStatus(id, status, updatedAt) {
      await repo.updateStatus(id, status, updatedAt);
    },
  };
}

export function createDrizzleReadingProgressRepository(
  repo: ReadingProgressRepo
): ReadingProgressRepository {
  return {
    async findByUserAndBook(userId, bookId) {
      const row = await repo.findByUserAndBook(userId, bookId);
      if (!row) return null;
      return createReadingProgress({
        id: row.id,
        userId: row.user_id,
        bookId: row.book_id,
        lastPageRead: row.last_page_read,
        updatedAt: row.updated_at,
      });
    },
    async create(p) {
      await repo.create({
        id: p.id,
        user_id: p.userId,
        book_id: p.bookId,
        last_page_read: p.lastPageRead,
        updated_at: p.updatedAt,
      });
    },
    async update(id, lastPageRead, updatedAt) {
      await repo.update(id, lastPageRead, updatedAt);
    },
  };
}

export function createDrizzleBookReviewRepository(
  repo: ReviewRepo
): BookReviewRepository {
  return {
    async create(r) {
      await repo.create({
        id: r.id,
        user_id: r.userId,
        username: r.username,
        book_id: r.bookId,
        rating: r.rating,
        review_text: r.reviewText,
      });
    },
  };
}
