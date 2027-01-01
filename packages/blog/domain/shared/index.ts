export interface ClockPort {
  nowSeconds(): number;
  nowMillis(): number;
}

export interface IdGeneratorPort {
  nextId(): string;
}

export interface MediaObjectStoragePort {
  deleteObject(key: string): Promise<void>;
}

export function slugify(input: string): string {
  const slug = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "untitled";
}

export function normalizePostPath(slug: string): string {
  const clean = slug.replace(/^\/+/, "");
  return clean.startsWith("posts/") ? `/${clean}` : `/posts/${clean}`;
}
