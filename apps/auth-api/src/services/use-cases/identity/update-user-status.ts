import {
  setUserActiveStatus,
  type User,
  type UserRepository,
} from "@niwa/oauth/domain/identity";
import type {
  IdpSessionRepository,
  RefreshTokenRepository,
} from "@niwa/oauth/domain/sessions";
import type { ClockPort } from "@niwa/oauth/domain/shared";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface UpdateUserStatusCommand {
  readonly callerId: string;
  readonly userId: string;
  readonly isActive: boolean;
}

export interface UpdateUserStatusDeps {
  readonly userRepo: UserRepository;
  readonly refreshTokenRepo: RefreshTokenRepository;
  readonly idpSessionRepo?: IdpSessionRepository;
  readonly clock: ClockPort;
}

export interface UpdateUserStatusResult {
  readonly user: User;
  readonly revokedSessions: number;
}

export async function executeUpdateUserStatus(
  command: UpdateUserStatusCommand,
  deps: UpdateUserStatusDeps
): Promise<UpdateUserStatusResult> {
  const existing = await deps.userRepo.findById(command.userId);
  if (!existing) {
    // Still enforce self-deactivation rule before returning not found if callerId === userId
    if (command.userId === command.callerId && !command.isActive) {
      setUserActiveStatus(
        {
          id: command.userId,
          email: "",
          passwordHash: "",
          name: "",
          whatsappNumber: "",
          isActive: true,
          emailVerifiedAt: null,
          createdAt: 0,
          updatedAt: 0,
        },
        { callerId: command.callerId, isActive: false, now: 0 }
      );
    }
    throw new ApplicationError("USER_NOT_FOUND", "User not found");
  }

  const now = deps.clock.nowSeconds();
  const updated = setUserActiveStatus(existing, {
    callerId: command.callerId,
    isActive: command.isActive,
    now,
  });

  await deps.userRepo.updateStatus(updated.id, {
    isActive: updated.isActive,
    updatedAt: updated.updatedAt,
  });

  let revokedSessions = 0;
  if (!updated.isActive) {
    const revokedRefresh = await deps.refreshTokenRepo.revokeAllForUser(
      updated.id,
      now
    );
    const revokedIdp = deps.idpSessionRepo
      ? await deps.idpSessionRepo.revokeAllForUser(updated.id, now)
      : 0;
    revokedSessions = revokedRefresh + revokedIdp;
  }

  return {
    user: updated,
    revokedSessions,
  };
}
