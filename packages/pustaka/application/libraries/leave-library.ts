import {
  assertCanLeaveLibrary,
  type LibraryMemberRepository,
  type LibraryRepository,
} from "../../domain/libraries/index.ts";
import { assertCanViewLibrary } from "./access.ts";

export interface LeaveLibraryCommand {
  readonly libraryId: string;
  readonly actorId: string;
}

export interface LeaveLibraryDeps {
  readonly libraryRepo: LibraryRepository;
  readonly memberRepo: LibraryMemberRepository;
}

export async function executeLeaveLibrary(
  command: LeaveLibraryCommand,
  deps: LeaveLibraryDeps
): Promise<{ libraryId: string }> {
  const { library, role } = await assertCanViewLibrary(
    command.libraryId,
    command.actorId,
    deps
  );

  assertCanLeaveLibrary(role);
  await deps.memberRepo.deleteByLibraryAndUser(library.id, command.actorId);
  return { libraryId: library.id };
}
