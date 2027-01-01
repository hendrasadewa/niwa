import {
  createLibraryInvite,
  type LibraryInvite,
  type LibraryInviteRepository,
  type LibraryMemberRepository,
  type LibraryRepository,
} from "../../domain/libraries/index.ts";
import type {
  ClockPort,
  CodeGeneratorPort,
  IdGeneratorPort,
} from "../../domain/shared/index.ts";
import { assertLibraryOwner } from "./access.ts";

export interface CreateLibraryInviteCommand {
  readonly libraryId: string;
  readonly actorId: string;
  readonly maxUses?: number | null;
  readonly expiresInHours?: number | null;
}

export interface CreateLibraryInviteDeps {
  readonly libraryRepo: LibraryRepository;
  readonly memberRepo: LibraryMemberRepository;
  readonly inviteRepo: LibraryInviteRepository;
  readonly codes: CodeGeneratorPort;
  readonly ids: IdGeneratorPort;
  readonly clock: ClockPort;
}

export async function executeCreateLibraryInvite(
  command: CreateLibraryInviteCommand,
  deps: CreateLibraryInviteDeps
): Promise<LibraryInvite> {
  const library = await assertLibraryOwner(
    command.libraryId,
    command.actorId,
    deps
  );
  const now = deps.clock.nowSeconds();
  const expiresAt =
    command.expiresInHours !== undefined && command.expiresInHours !== null
      ? now + command.expiresInHours * 3600
      : null;

  const invite = createLibraryInvite({
    id: deps.ids.nextId(),
    libraryId: library.id,
    code: deps.codes.generateInviteCode(12),
    createdBy: command.actorId,
    maxUses: command.maxUses ?? null,
    usesCount: 0,
    expiresAt,
    revokedAt: null,
    createdAt: now,
  });

  await deps.inviteRepo.create(invite);
  return invite;
}
