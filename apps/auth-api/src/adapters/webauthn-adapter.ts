import type { WebAuthnProviderPort } from "@niwa/oauth/domain/shared";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type AuthenticatorTransportFuture,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import {
  base64UrlToUint8Array,
  uint8ArrayToBase64Url,
  type ResolvedWebAuthnConfig,
} from "../utils/webauthn";

export function createSimpleWebAuthnAdapter(
  config: ResolvedWebAuthnConfig
): WebAuthnProviderPort {
  return {
    async generateRegistrationOptions(input) {
      const options = await generateRegistrationOptions({
        rpName: config.rpName,
        rpID: config.rpID,
        userID: new TextEncoder().encode(input.userId),
        userName: input.userEmail,
        userDisplayName: input.userDisplayName,
        attestationType: "none",
        excludeCredentials: input.excludeCredentials.map((cred) => ({
          id: cred.id,
          transports: [...cred.transports] as AuthenticatorTransportFuture[],
        })),
        authenticatorSelection: {
          residentKey: "preferred",
          userVerification: "preferred",
        },
      });
      return {
        challenge: options.challenge,
        options: options as unknown as Record<string, unknown>,
      };
    },

    async verifyRegistrationResponse(input) {
      const verification = await verifyRegistrationResponse({
        response: input.response as unknown as RegistrationResponseJSON,
        expectedChallenge: input.expectedChallenge,
        expectedOrigin: config.expectedOrigin,
        expectedRPID: config.rpID,
        requireUserVerification: true,
      });

      if (!verification.verified || !verification.registrationInfo) {
        return { verified: false };
      }

      const { credential, credentialDeviceType, credentialBackedUp } =
        verification.registrationInfo;

      return {
        verified: true,
        credential: {
          id: credential.id,
          publicKeyBase64Url: uint8ArrayToBase64Url(credential.publicKey),
          counter: credential.counter,
          transports: credential.transports ?? [],
          deviceType: credentialDeviceType,
          backedUp: credentialBackedUp,
        },
      };
    },

    async generateAuthenticationOptions() {
      const options = await generateAuthenticationOptions({
        rpID: config.rpID,
        userVerification: "required",
      });
      return {
        challenge: options.challenge,
        options: options as unknown as Record<string, unknown>,
      };
    },

    async verifyAuthenticationResponse(input) {
      const verification = await verifyAuthenticationResponse({
        response: input.response as unknown as AuthenticationResponseJSON,
        expectedChallenge: input.expectedChallenge,
        expectedOrigin: config.expectedOrigin,
        expectedRPID: config.rpID,
        requireUserVerification: true,
        credential: {
          id: input.credential.id,
          publicKey: base64UrlToUint8Array(input.credential.publicKeyBase64Url),
          counter: input.credential.counter,
          transports: [
            ...input.credential.transports,
          ] as AuthenticatorTransportFuture[],
        },
      });

      return {
        verified: verification.verified,
        newCounter: verification.authenticationInfo?.newCounter,
      };
    },
  };
}
