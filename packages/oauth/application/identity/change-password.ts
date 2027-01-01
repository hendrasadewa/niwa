import {
  assertUserActive,
  changeUserPassword,
  IdentityDomainError,
  type User,
  type UserRepository,
} from "../../domain/identity/index.ts";
import type {
  IdpSessionRepository,
  RefreshTokenRepository,
} from "../../domain/sessions/index.ts";
import type { ClockPort, PasswordHasherPort } from "../../domain/shared/index.ts";

export interface ChangePasswordCommand {
  readonly userId: string;
  readonly currentPassword: string;
  readonly newPassword: string;
  readonly revokeOtherSessions?: boolean;
  readonly keepSessionId?: string;
}

export interface ChangePasswordDeps {
  readonly userRepo: UserRepository;
  readonly refreshTokenRepo: RefreshTokenRepository;
  readonly idpSessionRepo?: IdpSessionRepository;
  readonly passwordHasher: PasswordHasherPort;
  readonly clock: ClockPort;
}

export interface ChangePasswordResult {
  readonly user: User;
  readonly revokedSessions: number;
  readonly updatedAt: number;
}

export async function executeChangePassword(
  command: ChangePasswordCommand,
  deps: ChangePasswordDeps
): Promise<ChangePasswordResult> {
  const user = assertUserActive(await deps.userRepo.findById(command.userId));

  const isCurrentValid = await deps.passwordHasher.verify(
    command.currentPassword,
    user.passwordHash
  );
  if (!isCurrentValid) {
    throw new IdentityDomainError(
      "INVALID_CURRENT_PASSWORD",
      "Current password is incorrect"
    );
  }

  const now = deps.clock.nowSeconds();
  const newHash = await deps.passwordHasher.hash(command.newPassword);
  const updated = changeUserPassword(user, { passwordHash: newHash, now });

  await deps.userRepo.updatePassword(user.id, {
    passwordHash: updated.passwordHash,
    updatedAt: updated.updatedAt,
  });

  let revokedSessions = 0;
  if (command.revokeOtherSessions !== false) {
    if (deps.idpSessionRepo) {
      revokedSessions = command.keepSessionId
        ? await deps.idpSessionRepo.revokeAllExcept(
            user.id,
            command.keepSessionId,
            now
          )
        : await deps.idpSessionRepo.revokeAllForUser(user.id, now);
    }
    await deps.refreshTokenRepo.revokeAllForUser(user.id, now);
  }

  return {
    user: updated,
    revokedSessions,
    updatedAt: now,
  };
}
