import type {
  IdpSessionRepository,
  RefreshTokenRepository,
} from "../../domain/sessions/index.ts";
import type { ClockPort } from "../../domain/shared/index.ts";

export interface LogoutAllSessionsCommand {
  readonly userId: string;
}

export interface LogoutAllSessionsDeps {
  readonly refreshTokenRepo: RefreshTokenRepository;
  readonly idpSessionRepo?: IdpSessionRepository;
  readonly clock: ClockPort;
}

export interface LogoutAllSessionsResult {
  readonly revokedRefreshTokens: number;
  readonly revokedIdpSessions: number;
  readonly totalRevoked: number;
}

export async function executeLogoutAllSessions(
  command: LogoutAllSessionsCommand,
  deps: LogoutAllSessionsDeps
): Promise<LogoutAllSessionsResult> {
  const now = deps.clock.nowSeconds();
  const [revokedRefreshTokens, revokedIdpSessions] = await Promise.all([
    deps.refreshTokenRepo.revokeAllForUser(command.userId, now),
    deps.idpSessionRepo
      ? deps.idpSessionRepo.revokeAllForUser(command.userId, now)
      : Promise.resolve(0),
  ]);

  return {
    revokedRefreshTokens,
    revokedIdpSessions,
    totalRevoked: revokedRefreshTokens + revokedIdpSessions,
  };
}
