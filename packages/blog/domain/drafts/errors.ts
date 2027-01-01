export type BlogDomainErrorCode =
  | "DRAFT_NOT_FOUND"
  | "SLUG_ALREADY_EXISTS"
  | "DRAFT_INCOMPLETE";

export class BlogDomainError extends Error {
  readonly code: BlogDomainErrorCode;
  readonly slug?: string;
  readonly missingFields?: readonly string[];

  constructor(
    code: BlogDomainErrorCode,
    message: string,
    details?: {
      readonly slug?: string;
      readonly missingFields?: readonly string[];
    }
  ) {
    super(message);
    this.name = "BlogDomainError";
    this.code = code;
    this.slug = details?.slug;
    this.missingFields = details?.missingFields;
  }
}
