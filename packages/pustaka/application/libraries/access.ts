import {
  LibraryDomainError,
  type Library,
  type LibraryMemberRepository,
  type LibraryRepository,
  type LibraryRole,
} from "../../domain/libraries/index.ts";

export async function getViewerLibraryRole(
  library: Library,
  viewerUserId: string | null,
  memberRepo: LibraryMemberRepository
): Promise<LibraryRole | null> {
  if (!viewerUserId) return null;
  if (library.ownerId === viewerUserId) return "owner";
  const membership = await memberRepo.findByLibraryAndUser(
    library.id,
    viewerUserId
  );
  return membership ? "member" : null;
}

export async function assertCanViewLibrary(
  libraryId: string,
  viewerUserId: string | null,
  deps: {
    readonly libraryRepo: LibraryRepository;
    readonly memberRepo: LibraryMemberRepository;
  },
  notFoundError?: () => Error
): Promise<{ library: Library; role: LibraryRole | null }> {
  const throwNotFound = (): never => {
    throw notFoundError
      ? notFoundError()
      : new LibraryDomainError("LIBRARY_NOT_FOUND", "Library not found");
  };

  const library = await deps.libraryRepo.findById(libraryId);
  if (!library) {
    throwNotFound();
  }
  const role = await getViewerLibraryRole(
    library!,
    viewerUserId,
    deps.memberRepo
  );
  if (library!.visibility !== "public" && role === null) {
    throwNotFound();
  }
  return { library: library!, role };
}

export async function assertLibraryOwner(
  libraryId: string,
  actorUserId: string,
  deps: {
    readonly libraryRepo: LibraryRepository;
    readonly memberRepo: LibraryMemberRepository;
  },
  notFoundError?: () => Error
): Promise<Library> {
  const throwNotFound = (): never => {
    throw notFoundError
      ? notFoundError()
      : new LibraryDomainError("LIBRARY_NOT_FOUND", "Library not found");
  };

  const library = await deps.libraryRepo.findById(libraryId);
  if (!library) {
    throwNotFound();
  }
  if (library!.ownerId === actorUserId) {
    return library!;
  }
  const role = await getViewerLibraryRole(
    library!,
    actorUserId,
    deps.memberRepo
  );
  if (library!.visibility !== "public" && role === null) {
    throwNotFound();
  }
  throw new LibraryDomainError(
    "LIBRARY_FORBIDDEN",
    "Only the library owner can perform this action"
  );
}
