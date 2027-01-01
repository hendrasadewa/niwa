import {
  createLibrary,
  LibraryDomainError,
  type Library,
  type LibraryRepository,
  type LibraryVisibility,
} from "../../domain/libraries/index.ts";
import {
  slugifyLibraryName,
  type ClockPort,
  type CodeGeneratorPort,
  type IdGeneratorPort,
} from "../../domain/shared/index.ts";

export interface CreateLibraryCommand {
  readonly name: string;
  readonly slug?: string;
  readonly description?: string | null;
  readonly visibility?: LibraryVisibility;
  readonly actorId: string;
  readonly actorUsername: string;
}

export interface CreateLibraryDeps {
  readonly libraryRepo: LibraryRepository;
  readonly codes: CodeGeneratorPort;
  readonly ids: IdGeneratorPort;
  readonly clock: ClockPort;
}

async function resolveUniqueSlug(
  name: string,
  requestedSlug: string | undefined,
  deps: Pick<CreateLibraryDeps, "libraryRepo" | "codes" | "ids">
): Promise<string> {
  if (requestedSlug) {
    const existing = await deps.libraryRepo.findBySlug(requestedSlug);
    if (existing) {
      throw new LibraryDomainError(
        "LIBRARY_SLUG_CONFLICT",
        `A library with slug '${requestedSlug}' already exists`,
        { slug: requestedSlug }
      );
    }
    return requestedSlug;
  }

  const base = slugifyLibraryName(name);
  if (!(await deps.libraryRepo.findBySlug(base))) {
    return base;
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = `${base}-${deps.codes.generateShortSuffix(5)}`;
    if (!(await deps.libraryRepo.findBySlug(candidate))) {
      return candidate;
    }
  }

  return `${base}-${deps.ids.nextId().slice(0, 8)}`;
}

export async function executeCreateLibrary(
  command: CreateLibraryCommand,
  deps: CreateLibraryDeps
): Promise<Library> {
  const slug = await resolveUniqueSlug(command.name, command.slug, deps);
  const now = deps.clock.nowSeconds();

  const library = createLibrary({
    id: deps.ids.nextId(),
    name: command.name,
    slug,
    description: command.description ?? null,
    ownerId: command.actorId,
    ownerName: command.actorUsername,
    visibility: command.visibility ?? "private",
    createdAt: now,
    updatedAt: now,
  });

  await deps.libraryRepo.create(library);
  return library;
}
