export type LibraryDomainErrorCode =
  | "LIBRARY_NOT_FOUND"
  | "LIBRARY_SLUG_CONFLICT"
  | "LIBRARY_FORBIDDEN"
  | "LIBRARY_NOT_EMPTY"
  | "MEMBER_NOT_FOUND"
  | "ALREADY_LIBRARY_MEMBER"
  | "CANNOT_LEAVE_AS_OWNER"
  | "CANNOT_TRANSFER_TO_SELF"
  | "OWNER_NOT_MEMBER"
  | "INVITE_NOT_FOUND"
  | "INVITE_REVOKED"
  | "INVITE_EXPIRED"
  | "INVITE_MAX_USES_REACHED";

export class LibraryDomainError extends Error {
  readonly code: LibraryDomainErrorCode;
  readonly slug?: string;
  readonly bookCount?: number;

  constructor(
    code: LibraryDomainErrorCode,
    message: string,
    details?: { readonly slug?: string; readonly bookCount?: number }
  ) {
    super(message);
    this.name = "LibraryDomainError";
    this.code = code;
    this.slug = details?.slug;
    this.bookCount = details?.bookCount;
  }
}
