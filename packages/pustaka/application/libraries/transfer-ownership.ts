import {
  assertCanTransferOwnership,
  LibraryDomainError,
  type Library,
  type LibraryMemberRepository,
  type LibraryRepository,
} from "../../domain/libraries/index.ts";
import type { ClockPort, IdGeneratorPort } from "../../domain/shared/index.ts";
import { assertLibraryOwner } from "./access.ts";

export interface TransferOwnershipCommand {
  readonly libraryId: string;
  readonly newOwnerId: string;
  readonly actorId: string;
  readonly actorUsername: string;
}

export interface TransferOwnershipDeps {
  readonly libraryRepo: LibraryRepository;
  readonly memberRepo: LibraryMemberRepository;
  readonly ids: IdGeneratorPort;
  readonly clock: ClockPort;
}

export async function executeTransferOwnership(
  command: TransferOwnershipCommand,
  deps: TransferOwnershipDeps
): Promise<Library> {
  const existing = await assertLibraryOwner(
    command.libraryId,
    command.actorId,
    deps
  );

  assertCanTransferOwnership(existing, command.newOwnerId);

  const targetMember = await deps.memberRepo.findByLibraryAndUser(
    existing.id,
    command.newOwnerId
  );
  if (!targetMember) {
    throw new LibraryDomainError(
      "OWNER_NOT_MEMBER",
      "New owner must already be a member of this library"
    );
  }

  const now = deps.clock.nowSeconds();
  await deps.libraryRepo.transferOwnershipAtomic({
    libraryId: existing.id,
    previousOwnerId: existing.ownerId,
    previousOwnerName: command.actorUsername || existing.ownerName,
    newOwnerId: targetMember.userId,
    newOwnerName: targetMember.username,
    previousOwnerMemberId: deps.ids.nextId(),
    now,
  });

  return Object.freeze({
    ...existing,
    ownerId: targetMember.userId,
    ownerName: targetMember.username,
    updatedAt: now,
  });
}
