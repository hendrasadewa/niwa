import { CatalogDomainError } from "@niwa/pustaka/domain/catalog";
import { LibraryDomainError } from "@niwa/pustaka/domain/libraries";
import { ReadingDomainError } from "@niwa/pustaka/domain/reading";
import { LibraryErrors } from "./library";

export function mapPustakaDomainError(err: unknown): never {
  if (err instanceof LibraryDomainError) {
    switch (err.code) {
      case "LIBRARY_NOT_FOUND":
        throw LibraryErrors.libraryNotFound(err.message);
      case "LIBRARY_SLUG_CONFLICT":
        throw LibraryErrors.librarySlugConflict(err.slug ?? "");
      case "LIBRARY_FORBIDDEN":
        throw LibraryErrors.libraryForbidden(err.message);
      case "LIBRARY_NOT_EMPTY":
        throw LibraryErrors.libraryNotEmpty(err.bookCount ?? 0);
      case "MEMBER_NOT_FOUND":
        throw LibraryErrors.memberNotFound();
      case "ALREADY_LIBRARY_MEMBER":
        throw LibraryErrors.alreadyLibraryMember(err.message);
      case "CANNOT_LEAVE_AS_OWNER":
        throw LibraryErrors.cannotLeaveAsOwner();
      case "CANNOT_TRANSFER_TO_SELF":
        throw LibraryErrors.cannotTransferToSelf();
      case "OWNER_NOT_MEMBER":
        throw LibraryErrors.ownerNotMember(err.message);
      case "INVITE_NOT_FOUND":
        throw LibraryErrors.inviteNotFound();
      case "INVITE_REVOKED":
        throw LibraryErrors.inviteRevoked();
      case "INVITE_EXPIRED":
        throw LibraryErrors.inviteExpired();
      case "INVITE_MAX_USES_REACHED":
        throw LibraryErrors.inviteMaxUsesReached();
    }
  }

  if (err instanceof CatalogDomainError) {
    switch (err.code) {
      case "BOOKSHELF_NOT_FOUND":
        throw LibraryErrors.bookshelfNotFound(err.message);
      case "BOOKSHELF_WRONG_LIBRARY":
        throw LibraryErrors.bookshelfWrongLibrary();
      case "BOOK_NOT_FOUND":
        throw LibraryErrors.bookNotFound();
      case "OWNER_NOT_MEMBER":
        throw LibraryErrors.ownerNotMember(err.message);
      case "OWNER_NAME_REQUIRED":
        throw LibraryErrors.ownerNameRequired();
    }
  }

  if (err instanceof ReadingDomainError) {
    switch (err.code) {
      case "READING_LIST_CONFLICT":
        throw LibraryErrors.readingListAlreadyExists();
      case "READING_LIST_NOT_FOUND":
        throw LibraryErrors.readingListItemNotFound();
      case "PROGRESS_EXCEEDS_TOTAL_PAGES":
        throw LibraryErrors.progressExceedsTotalPages(
          err.lastPageRead ?? 0,
          err.totalPages ?? 0
        );
    }
  }

  throw err;
}
