import {
  assertUserActive,
  createVerificationToken,
  EMAIL_VERIFY_TOKEN_TTL_SECONDS,
  getResendCooldownRemaining,
  IdentityDomainError,
  type UserRepository,
  type VerificationTokenRepository,
} from "../../domain/identity/index.ts";
import type {
  ClockPort,
  IdGeneratorPort,
  MailerPort,
  TokenGeneratorPort,
  TokenHasherPort,
} from "../../domain/shared/index.ts";

export interface SendVerificationEmailCommand {
  readonly userId: string;
  readonly authWebUrl: string;
  readonly enforceCooldown?: boolean;
}

export interface SendVerificationEmailDeps {
  readonly userRepo: UserRepository;
  readonly verificationTokenRepo: VerificationTokenRepository;
  readonly mailer: MailerPort;
  readonly tokenGenerator: TokenGeneratorPort;
  readonly tokenHasher: TokenHasherPort;
  readonly ids: IdGeneratorPort;
  readonly clock: ClockPort;
}

export async function executeSendVerificationEmail(
  command: SendVerificationEmailCommand,
  deps: SendVerificationEmailDeps
): Promise<void> {
  const user = assertUserActive(await deps.userRepo.findById(command.userId));

  if (user.emailVerifiedAt !== null) {
    throw new IdentityDomainError(
      "EMAIL_ALREADY_VERIFIED",
      "Email address is already verified"
    );
  }

  const now = deps.clock.nowSeconds();
  if (command.enforceCooldown) {
    const latest =
      await deps.verificationTokenRepo.findLatestByUserAndPurpose(
        user.id,
        "email_verify"
      );
    const remaining = getResendCooldownRemaining(latest?.createdAt, now);
    if (remaining > 0) {
      throw new IdentityDomainError(
        "VERIFICATION_RESEND_RATE_LIMITED",
        `Please wait ${remaining} seconds before requesting another email`,
        { retryAfterSeconds: remaining }
      );
    }
  }

  await deps.verificationTokenRepo.invalidateActiveForUserAndPurpose(
    user.id,
    "email_verify",
    now
  );

  const rawToken = deps.tokenGenerator.generateVerificationToken("email_verify");
  const tokenHash = await deps.tokenHasher.hash(rawToken);

  await deps.verificationTokenRepo.create(
    createVerificationToken({
      id: deps.ids.nextId(),
      userId: user.id,
      purpose: "email_verify",
      tokenHash,
      expiresAt: now + EMAIL_VERIFY_TOKEN_TTL_SECONDS,
      createdAt: now,
    })
  );

  const baseUrl = command.authWebUrl.replace(/\/+$/, "");
  const verifyUrl = `${baseUrl}/verify-email?token=${encodeURIComponent(rawToken)}`;
  await deps.mailer.sendVerificationEmail({
    to: user.email,
    name: user.name,
    verifyUrl,
  });
}
