import type { RefreshTokenRepository } from "../../domain/sessions/index.ts";
import type { ClockPort, TokenHasherPort } from "../../domain/shared/index.ts";

export interface LogoutRefreshTokenCommand {
  readonly refreshToken?: string;
}

export interface LogoutRefreshTokenDeps {
  readonly refreshTokenRepo: RefreshTokenRepository;
  readonly tokenHasher: TokenHasherPort;
  readonly clock: ClockPort;
}

export async function executeLogoutRefreshToken(
  command: LogoutRefreshTokenCommand,
  deps: LogoutRefreshTokenDeps
): Promise<void> {
  if (!command.refreshToken) return;
  const tokenHash = await deps.tokenHasher.hash(command.refreshToken);
  const existing = await deps.refreshTokenRepo.findByTokenHash(tokenHash);
  if (!existing) return;

  await deps.refreshTokenRepo.revokeFamily(
    existing.familyId,
    deps.clock.nowSeconds()
  );
}
