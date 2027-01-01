export type ReadingDomainErrorCode =
  | "READING_LIST_CONFLICT"
  | "READING_LIST_NOT_FOUND"
  | "PROGRESS_EXCEEDS_TOTAL_PAGES";

export class ReadingDomainError extends Error {
  readonly code: ReadingDomainErrorCode;
  readonly lastPageRead?: number;
  readonly totalPages?: number;

  constructor(
    code: ReadingDomainErrorCode,
    message: string,
    details?: { readonly lastPageRead?: number; readonly totalPages?: number }
  ) {
    super(message);
    this.name = "ReadingDomainError";
    this.code = code;
    this.lastPageRead = details?.lastPageRead;
    this.totalPages = details?.totalPages;
  }
}
