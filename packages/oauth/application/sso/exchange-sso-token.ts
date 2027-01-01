import type { AppRepository, RegisteredApp } from "../../domain/rbac/index.ts";
import type {
  AccessTokenSignerPort,
  AccessTokenSubject,
} from "../../domain/shared/index.ts";
import {
  assertValidRedirectUri,
  isConsentActive,
  SsoDomainError,
  type ConsentRepository,
} from "../../domain/sso/index.ts";

export interface ExchangeSsoTokenCommand {
  readonly appId: string;
  readonly redirectUri?: string;
  readonly session?: {
    readonly id: string;
    readonly amr: readonly string[];
  };
  readonly subject?: AccessTokenSubject;
  readonly accessTokenTtl: number;
  readonly authWebUrl: string;
}

export interface ExchangeSsoTokenDeps {
  readonly appRepo: AppRepository;
  readonly consentRepo: ConsentRepository;
  readonly tokenSigner: AccessTokenSignerPort;
}

export type ExchangeSsoTokenResult =
  | { readonly status: "unauthenticated" }
  | {
      readonly status: "consent_required";
      readonly app: RegisteredApp;
      readonly consentUrl: string;
    }
  | {
      readonly status: "authenticated";
      readonly token: string;
      readonly expiresIn: number;
    };

export async function executeExchangeSsoToken(
  command: ExchangeSsoTokenCommand,
  deps: ExchangeSsoTokenDeps
): Promise<ExchangeSsoTokenResult> {
  const app = await deps.appRepo.findById(command.appId);
  if (!app) {
    throw new SsoDomainError(
      "APP_NOT_FOUND",
      `Application '${command.appId}' is not registered`,
      { appId: command.appId }
    );
  }

  if (command.redirectUri) {
    assertValidRedirectUri(command.redirectUri, app.allowedRedirectUris);
  }

  if (!command.session || !command.subject) {
    return { status: "unauthenticated" };
  }

  if (app.requireConsent) {
    const consent = await deps.consentRepo.findByUserAndApp(
      command.subject.id,
      app.id
    );
    if (!isConsentActive(consent)) {
      const params = new URLSearchParams({ app: app.id });
      if (command.redirectUri) {
        params.set("redirect_uri", command.redirectUri);
      }
      return {
        status: "consent_required",
        app,
        consentUrl: `${command.authWebUrl}/consent?${params.toString()}`,
      };
    }
  }

  const token = await deps.tokenSigner.sign(command.subject, {
    ttlSeconds: command.accessTokenTtl,
    appId: app.id,
    sessionId: command.session.id,
    amr: command.session.amr,
    emailVerified: Boolean(command.subject.emailVerifiedAt),
  });

  return {
    status: "authenticated",
    token,
    expiresIn: command.accessTokenTtl,
  };
}
