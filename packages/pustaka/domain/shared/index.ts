export interface ClockPort {
  nowSeconds(): number;
}

export interface IdGeneratorPort {
  nextId(): string;
}

export interface CodeGeneratorPort {
  generateShortSuffix(length: number): string;
  generateInviteCode(length: number): string;
}

export interface CoverStoragePort {
  delete(key: string): Promise<void>;
}

export function slugifyLibraryName(name: string): string {
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 56);
  return base.length >= 2 ? base : "library";
}
