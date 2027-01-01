import type { PasskeyRepository } from "@niwa/oauth/domain/passkeys";
import { ApplicationError } from "../../../errors/application-error.ts";

export interface DeletePasskeyCommand {
  readonly userId: string;
  readonly passkeyId: string;
}

export interface DeletePasskeyDeps {
  readonly passkeyRepo: PasskeyRepository;
}

export async function executeDeletePasskey(
  command: DeletePasskeyCommand,
  deps: DeletePasskeyDeps
): Promise<void> {
  const deleted = await deps.passkeyRepo.deleteCredentialForUser(
    command.passkeyId,
    command.userId
  );
  if (!deleted) {
    throw new ApplicationError("PASSKEY_NOT_FOUND", "Passkey not found");
  }
}
