import {
  assertUserActive,
  assertVerificationTokenUsable,
  markUserEmailVerified,
  type UserRepository,
  type VerificationTokenRepository,
} from "../../domain/identity/index.ts";
import type { ClockPort, TokenHasherPort } from "../../domain/shared/index.ts";

export interface VerifyEmailCommand {
  readonly rawToken: string;
}

export interface VerifyEmailDeps {
  readonly userRepo: UserRepository;
  readonly verificationTokenRepo: VerificationTokenRepository;
  readonly tokenHasher: TokenHasherPort;
  readonly clock: ClockPort;
}

export async function executeVerifyEmail(
  command: VerifyEmailCommand,
  deps: VerifyEmailDeps
): Promise<{ emailVerifiedAt: number }> {
  const tokenHash = await deps.tokenHasher.hash(command.rawToken);
  const record = await deps.verificationTokenRepo.findByTokenHash(tokenHash);
  const now = deps.clock.nowSeconds();

  const usable = assertVerificationTokenUsable(
    record,
    "email_verify",
    now,
    "Email verification link is invalid or has expired"
  );

  const user = assertUserActive(await deps.userRepo.findById(usable.userId));

  await deps.verificationTokenRepo.markConsumed(usable.id, now);
  const verifiedUser = markUserEmailVerified(user, now);

  if (user.emailVerifiedAt === null && verifiedUser.emailVerifiedAt !== null) {
    await deps.userRepo.markEmailVerified(user.id, {
      emailVerifiedAt: verifiedUser.emailVerifiedAt,
      updatedAt: now,
    });
  }

  return { emailVerifiedAt: verifiedUser.emailVerifiedAt ?? now };
}
