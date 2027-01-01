import {
  LibraryDomainError,
  type LibraryInviteRepository,
  type LibraryMemberRepository,
  type LibraryRepository,
} from "../../domain/libraries/index.ts";
import type { ClockPort } from "../../domain/shared/index.ts";
import { assertLibraryOwner } from "./access.ts";

export interface RevokeLibraryInviteCommand {
  readonly libraryId: string;
  readonly inviteId: string;
  readonly actorId: string;
}

export interface RevokeLibraryInviteDeps {
  readonly libraryRepo: LibraryRepository;
  readonly memberRepo: LibraryMemberRepository;
  readonly inviteRepo: LibraryInviteRepository;
  readonly clock: ClockPort;
}

export async function executeRevokeLibraryInvite(
  command: RevokeLibraryInviteCommand,
  deps: RevokeLibraryInviteDeps
): Promise<{ id: string }> {
  const library = await assertLibraryOwner(
    command.libraryId,
    command.actorId,
    deps
  );
  const invite = await deps.inviteRepo.findById(command.inviteId);
  if (!invite || invite.libraryId !== library.id) {
    throw new LibraryDomainError("INVITE_NOT_FOUND", "Library invite not found");
  }

  if (invite.revokedAt === null) {
    await deps.inviteRepo.revoke(invite.id, deps.clock.nowSeconds());
  }

  return { id: invite.id };
}
