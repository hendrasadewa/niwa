export interface WebAuthnExistingCredential {
  readonly id: string;
  readonly transports: readonly string[];
}

export interface WebAuthnRegistrationVerificationResult {
  readonly verified: boolean;
  readonly credential?: {
    readonly id: string;
    readonly publicKeyBase64Url: string;
    readonly counter: number;
    readonly transports: readonly string[];
    readonly deviceType: string;
    readonly backedUp: boolean;
  };
}

export interface WebAuthnAuthenticationVerificationResult {
  readonly verified: boolean;
  readonly newCounter?: number;
}

export interface WebAuthnProviderPort {
  generateRegistrationOptions(input: {
    userId: string;
    userEmail: string;
    userDisplayName: string;
    excludeCredentials: readonly WebAuthnExistingCredential[];
  }): Promise<{ challenge: string; options: Record<string, unknown> }>;

  verifyRegistrationResponse(input: {
    response: Record<string, unknown>;
    expectedChallenge: string;
  }): Promise<WebAuthnRegistrationVerificationResult>;

  generateAuthenticationOptions(): Promise<{
    challenge: string;
    options: Record<string, unknown>;
  }>;

  verifyAuthenticationResponse(input: {
    response: Record<string, unknown>;
    expectedChallenge: string;
    credential: {
      readonly id: string;
      readonly publicKeyBase64Url: string;
      readonly counter: number;
      readonly transports: readonly string[];
    };
  }): Promise<WebAuthnAuthenticationVerificationResult>;
}
