import {
  LibraryDomainError,
  type LibraryMemberRepository,
  type LibraryRepository,
} from "../../domain/libraries/index.ts";
import { assertLibraryOwner } from "./access.ts";

export interface RemoveMemberCommand {
  readonly libraryId: string;
  readonly memberUserId: string;
  readonly actorId: string;
}

export interface RemoveMemberDeps {
  readonly libraryRepo: LibraryRepository;
  readonly memberRepo: LibraryMemberRepository;
}

export async function executeRemoveMember(
  command: RemoveMemberCommand,
  deps: RemoveMemberDeps
): Promise<{ userId: string }> {
  const library = await assertLibraryOwner(
    command.libraryId,
    command.actorId,
    deps
  );

  const member = await deps.memberRepo.findByLibraryAndUser(
    library.id,
    command.memberUserId
  );
  if (!member) {
    throw new LibraryDomainError(
      "MEMBER_NOT_FOUND",
      "Member not found in this library"
    );
  }

  await deps.memberRepo.deleteByLibraryAndUser(library.id, command.memberUserId);
  return { userId: command.memberUserId };
}
