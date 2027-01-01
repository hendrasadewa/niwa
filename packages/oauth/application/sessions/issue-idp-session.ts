import {
  createIdpSession,
  type IdpSession,
  type IdpSessionRepository,
} from "../../domain/sessions/index.ts";
import type {
  ClockPort,
  IdGeneratorPort,
  TokenGeneratorPort,
  TokenHasherPort,
} from "../../domain/shared/index.ts";

export interface IssueIdpSessionCommand {
  readonly userId: string;
  readonly amr?: readonly string[];
  readonly ipAddress?: string | null;
  readonly userAgent?: string | null;
  readonly idpSessionTtl: number;
}

export interface IssueIdpSessionDeps {
  readonly idpSessionRepo: IdpSessionRepository;
  readonly tokenGenerator: TokenGeneratorPort;
  readonly tokenHasher: TokenHasherPort;
  readonly ids: IdGeneratorPort;
  readonly clock: ClockPort;
}

export interface IssueIdpSessionResult {
  readonly session: IdpSession;
  readonly rawToken: string;
  readonly maxAge: number;
}

export async function executeIssueIdpSession(
  command: IssueIdpSessionCommand,
  deps: IssueIdpSessionDeps
): Promise<IssueIdpSessionResult> {
  const now = deps.clock.nowSeconds();
  const rawToken = deps.tokenGenerator.generateSessionToken();
  const sessionHash = await deps.tokenHasher.hash(rawToken);

  const session = createIdpSession({
    id: deps.ids.nextId(),
    userId: command.userId,
    sessionHash,
    amr: command.amr,
    ipAddress: command.ipAddress,
    userAgent: command.userAgent,
    lastSeenAt: now,
    expiresAt: now + command.idpSessionTtl,
    createdAt: now,
  });

  await deps.idpSessionRepo.create(session);

  return {
    session,
    rawToken,
    maxAge: command.idpSessionTtl,
  };
}
