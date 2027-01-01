import type { IdpSessionRepository } from "../../domain/sessions/index.ts";
import type { ClockPort } from "../../domain/shared/index.ts";
import { ApplicationError } from "../errors.ts";

export interface RevokeIdpSessionCommand {
  readonly sessionId?: string;
  readonly userId?: string;
}

export interface RevokeIdpSessionDeps {
  readonly idpSessionRepo: IdpSessionRepository;
  readonly clock: ClockPort;
}

export async function executeRevokeIdpSession(
  command: RevokeIdpSessionCommand,
  deps: RevokeIdpSessionDeps
): Promise<void> {
  if (!command.sessionId) return;
  const now = deps.clock.nowSeconds();

  if (command.userId) {
    const revoked = await deps.idpSessionRepo.revokeForUserById(
      command.userId,
      command.sessionId,
      now
    );
    if (!revoked) {
      throw new ApplicationError("SESSION_NOT_FOUND", "Session not found");
    }
    return;
  }

  await deps.idpSessionRepo.revokeById(command.sessionId, now);
}
