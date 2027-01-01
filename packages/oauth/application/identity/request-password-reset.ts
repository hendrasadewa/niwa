import {
  createVerificationToken,
  getResendCooldownRemaining,
  PASSWORD_RESET_TOKEN_TTL_SECONDS,
  type UserRepository,
  type VerificationTokenRepository,
} from "../../domain/identity/index.ts";
import {
  normalizeEmail,
  type ClockPort,
  type IdGeneratorPort,
  type MailerPort,
  type TokenGeneratorPort,
  type TokenHasherPort,
} from "../../domain/shared/index.ts";

export interface RequestPasswordResetCommand {
  readonly email: string;
  readonly authWebUrl: string;
}

export interface RequestPasswordResetDeps {
  readonly userRepo: UserRepository;
  readonly verificationTokenRepo: VerificationTokenRepository;
  readonly mailer: MailerPort;
  readonly tokenGenerator: TokenGeneratorPort;
  readonly tokenHasher: TokenHasherPort;
  readonly ids: IdGeneratorPort;
  readonly clock: ClockPort;
}

export async function executeRequestPasswordReset(
  command: RequestPasswordResetCommand,
  deps: RequestPasswordResetDeps
): Promise<void> {
  const normalizedEmail = normalizeEmail(command.email);
  const user = await deps.userRepo.findByEmail(normalizedEmail);
  // Always succeed silently if user does not exist or is inactive (anti-enumeration)
  if (!user || !user.isActive) {
    return;
  }

  const now = deps.clock.nowSeconds();
  const latest = await deps.verificationTokenRepo.findLatestByUserAndPurpose(
    user.id,
    "password_reset"
  );
  if (getResendCooldownRemaining(latest?.createdAt, now) > 0) {
    // Silently absorb rapid duplicate requests without leaking account existence
    return;
  }

  await deps.verificationTokenRepo.invalidateActiveForUserAndPurpose(
    user.id,
    "password_reset",
    now
  );

  const rawToken =
    deps.tokenGenerator.generateVerificationToken("password_reset");
  const tokenHash = await deps.tokenHasher.hash(rawToken);

  await deps.verificationTokenRepo.create(
    createVerificationToken({
      id: deps.ids.nextId(),
      userId: user.id,
      purpose: "password_reset",
      tokenHash,
      expiresAt: now + PASSWORD_RESET_TOKEN_TTL_SECONDS,
      createdAt: now,
    })
  );

  const baseUrl = command.authWebUrl.replace(/\/+$/, "");
  const resetUrl = `${baseUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;
  await deps.mailer.sendPasswordResetEmail({
    to: user.email,
    name: user.name,
    resetUrl,
  });
}
