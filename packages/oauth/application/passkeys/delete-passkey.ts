import type { PasskeyRepository } from "../../domain/passkeys/index.ts";
import { ApplicationError } from "../errors.ts";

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
