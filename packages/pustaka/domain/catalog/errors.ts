export type CatalogDomainErrorCode =
  | "BOOKSHELF_NOT_FOUND"
  | "BOOKSHELF_WRONG_LIBRARY"
  | "BOOK_NOT_FOUND"
  | "OWNER_NOT_MEMBER"
  | "OWNER_NAME_REQUIRED";

export class CatalogDomainError extends Error {
  readonly code: CatalogDomainErrorCode;

  constructor(code: CatalogDomainErrorCode, message: string) {
    super(message);
    this.name = "CatalogDomainError";
    this.code = code;
  }
}
