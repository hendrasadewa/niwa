import {
  assertUserActive,
  assertVerificationTokenUsable,
  changeUserPassword,
  type UserRepository,
  type VerificationTokenRepository,
} from "@niwa/oauth/domain/identity";
import type {
  IdpSessionRepository,
  RefreshTokenRepository,
} from "@niwa/oauth/domain/sessions";
import type {
  ClockPort,
  PasswordHasherPort,
  TokenHasherPort,
} from "@niwa/oauth/domain/shared";

export interface ResetPasswordCommand {
  readonly rawToken: string;
  readonly newPassword: string;
}

export interface ResetPasswordDeps {
  readonly userRepo: UserRepository;
  readonly verificationTokenRepo: VerificationTokenRepository;
  readonly idpSessionRepo: IdpSessionRepository;
  readonly refreshTokenRepo: RefreshTokenRepository;
  readonly passwordHasher: PasswordHasherPort;
  readonly tokenHasher: TokenHasherPort;
  readonly clock: ClockPort;
}

export async function executeResetPassword(
  command: ResetPasswordCommand,
  deps: ResetPasswordDeps
): Promise<{ revokedSessions: number }> {
  const tokenHash = await deps.tokenHasher.hash(command.rawToken);
  const record = await deps.verificationTokenRepo.findByTokenHash(tokenHash);
  const now = deps.clock.nowSeconds();

  const usable = assertVerificationTokenUsable(
    record,
    "password_reset",
    now,
    "Password reset link is invalid or has expired"
  );

  const user = assertUserActive(await deps.userRepo.findById(usable.userId));
  const newHash = await deps.passwordHasher.hash(command.newPassword);
  const updated = changeUserPassword(user, { passwordHash: newHash, now });

  await deps.userRepo.updatePassword(user.id, {
    passwordHash: updated.passwordHash,
    updatedAt: updated.updatedAt,
  });
  await deps.verificationTokenRepo.markConsumed(usable.id, now);

  const [revokedSessions] = await Promise.all([
    deps.idpSessionRepo.revokeAllForUser(user.id, now),
    deps.refreshTokenRepo.revokeAllForUser(user.id, now),
  ]);

  return { revokedSessions };
}
