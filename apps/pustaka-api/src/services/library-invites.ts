import {
  executeCreateLibraryInvite,
  executeJoinByInvite,
  executeRevokeLibraryInvite,
} from "@niwa/pustaka/application";
import {
  createLibraryInvite,
  evaluateInviteState,
} from "@niwa/pustaka/domain/libraries";
import type { LibraryVisibility } from "@niwa/pustaka-validators";
import {
  createDrizzleLibraryInviteRepository,
  createDrizzleLibraryMemberRepository,
  createDrizzleLibraryRepository,
  pustakaClock,
  pustakaCodes,
  pustakaIds,
} from "../adapters/pustaka-repositories";
import { LibraryErrors } from "../errors/library";
import { mapPustakaDomainError } from "../errors/map-domain-error";
import type { LibraryRepo } from "../repositories/libraries";
import type {
  LibraryInviteRecord,
  LibraryInviteRepo,
} from "../repositories/library-invites";
import type {
  LibraryMemberRecord,
  LibraryMemberRepo,
} from "../repositories/library-members";
import type { AuthUser } from "../types/auth";
import type { InvitePreviewResponse } from "../types/library";
import { createLibraryAccess } from "./library-access";

export type LibraryInviteServiceDeps = {
  libraryRepo: LibraryRepo;
  libraryMemberRepo: LibraryMemberRepo;
  libraryInviteRepo: LibraryInviteRepo;
};

export function createLibraryInviteService({
  libraryRepo,
  libraryMemberRepo,
  libraryInviteRepo,
}: LibraryInviteServiceDeps) {
  const access = createLibraryAccess({ libraryRepo, libraryMemberRepo });
  const domainLibraryRepo = createDrizzleLibraryRepository(libraryRepo);
  const domainMemberRepo =
    createDrizzleLibraryMemberRepository(libraryMemberRepo);
  const domainInviteRepo =
    createDrizzleLibraryInviteRepository(libraryInviteRepo);

  return {
    // CQRS-Lite direct read
    async listInvites(
      libraryId: string,
      actor: AuthUser
    ): Promise<LibraryInviteRecord[]> {
      const library = await access.assertLibraryOwnerById(libraryId, actor.id);
      return libraryInviteRepo.listByLibrary(library.id);
    },

    async createInvite(
      libraryId: string,
      input: {
        max_uses?: number | null;
        expires_in_hours?: number | null;
      },
      actor: AuthUser
    ): Promise<LibraryInviteRecord> {
      try {
        const inv = await executeCreateLibraryInvite(
          {
            libraryId,
            actorId: actor.id,
            maxUses: input.max_uses,
            expiresInHours: input.expires_in_hours,
          },
          {
            libraryRepo: domainLibraryRepo,
            memberRepo: domainMemberRepo,
            inviteRepo: domainInviteRepo,
            codes: pustakaCodes,
            ids: pustakaIds,
            clock: pustakaClock,
          }
        );

        return {
          id: inv.id,
          library_id: inv.libraryId,
          code: inv.code,
          created_by: inv.createdBy,
          max_uses: inv.maxUses,
          uses_count: inv.usesCount,
          expires_at: inv.expiresAt,
          revoked_at: inv.revokedAt,
          created_at: inv.createdAt,
        };
      } catch (err) {
        mapPustakaDomainError(err);
      }
    },

    async revokeInvite(
      libraryId: string,
      inviteId: string,
      actor: AuthUser
    ): Promise<{ id: string }> {
      try {
        return await executeRevokeLibraryInvite(
          { libraryId, inviteId, actorId: actor.id },
          {
            libraryRepo: domainLibraryRepo,
            memberRepo: domainMemberRepo,
            inviteRepo: domainInviteRepo,
            clock: pustakaClock,
          }
        );
      } catch (err) {
        mapPustakaDomainError(err);
      }
    },

    // CQRS-Lite direct read
    async previewInvite(code: string): Promise<InvitePreviewResponse> {
      const invite = await libraryInviteRepo.findByCode(code);
      if (!invite) {
        throw LibraryErrors.inviteNotFound();
      }

      const library = await libraryRepo.findById(invite.library_id);
      if (!library) {
        throw LibraryErrors.inviteNotFound();
      }

      const state = evaluateInviteState(
        createLibraryInvite({
          id: invite.id,
          libraryId: invite.library_id,
          code: invite.code,
          createdBy: invite.created_by,
          maxUses: invite.max_uses,
          usesCount: invite.uses_count,
          expiresAt: invite.expires_at,
          revokedAt: invite.revoked_at,
          createdAt: invite.created_at,
        }),
        pustakaClock.nowSeconds()
      );

      return {
        code: invite.code,
        is_active: state.active,
        expires_at: invite.expires_at,
        max_uses: invite.max_uses,
        uses_count: invite.uses_count,
        library: {
          id: library.id,
          name: library.name,
          slug: library.slug,
          description: library.description,
          owner_name: library.owner_name,
          visibility: library.visibility as LibraryVisibility,
        },
      };
    },

    async joinByInvite(
      code: string,
      actor: AuthUser
    ): Promise<{ library_id: string; membership: LibraryMemberRecord }> {
      try {
        const res = await executeJoinByInvite(
          {
            code,
            actorId: actor.id,
            actorUsername: actor.username,
          },
          {
            libraryRepo: domainLibraryRepo,
            memberRepo: domainMemberRepo,
            inviteRepo: domainInviteRepo,
            ids: pustakaIds,
            clock: pustakaClock,
          }
        );

        return {
          library_id: res.libraryId,
          membership: {
            id: res.membership.id,
            library_id: res.membership.libraryId,
            user_id: res.membership.userId,
            username: res.membership.username,
            joined_at: res.membership.joinedAt,
          },
        };
      } catch (err) {
        mapPustakaDomainError(err);
      }
    },
  };
}

export type LibraryInviteService = ReturnType<
  typeof createLibraryInviteService
>;
