import {
  assertInviteUsable,
  createLibraryMember,
  LibraryDomainError,
  type LibraryInviteRepository,
  type LibraryMember,
  type LibraryMemberRepository,
  type LibraryRepository,
} from "../../domain/libraries/index.ts";
import type { ClockPort, IdGeneratorPort } from "../../domain/shared/index.ts";

export interface JoinByInviteCommand {
  readonly code: string;
  readonly actorId: string;
  readonly actorUsername: string;
}

export interface JoinByInviteDeps {
  readonly libraryRepo: LibraryRepository;
  readonly memberRepo: LibraryMemberRepository;
  readonly inviteRepo: LibraryInviteRepository;
  readonly ids: IdGeneratorPort;
  readonly clock: ClockPort;
}

export async function executeJoinByInvite(
  command: JoinByInviteCommand,
  deps: JoinByInviteDeps
): Promise<{ libraryId: string; membership: LibraryMember }> {
  const invite = await deps.inviteRepo.findByCode(command.code);
  if (!invite) {
    throw new LibraryDomainError("INVITE_NOT_FOUND", "Library invite not found");
  }

  const library = await deps.libraryRepo.findById(invite.libraryId);
  if (!library) {
    throw new LibraryDomainError("INVITE_NOT_FOUND", "Library invite not found");
  }

  const now = deps.clock.nowSeconds();
  assertInviteUsable(invite, now);

  if (library.ownerId === command.actorId) {
    throw new LibraryDomainError(
      "ALREADY_LIBRARY_MEMBER",
      "You already own this library"
    );
  }

  const existingMember = await deps.memberRepo.findByLibraryAndUser(
    library.id,
    command.actorId
  );
  if (existingMember) {
    throw new LibraryDomainError(
      "ALREADY_LIBRARY_MEMBER",
      "You are already a member or owner of this library"
    );
  }

  const membership = createLibraryMember({
    id: deps.ids.nextId(),
    libraryId: library.id,
    userId: command.actorId,
    username: command.actorUsername,
    joinedAt: now,
  });

  await deps.inviteRepo.acceptInviteAtomic({
    inviteId: invite.id,
    member: membership,
  });

  return { libraryId: library.id, membership };
}
