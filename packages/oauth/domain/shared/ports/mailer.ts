export interface MailerPort {
  sendVerificationEmail(input: {
    to: string;
    name: string;
    verifyUrl: string;
  }): Promise<void>;
  sendPasswordResetEmail(input: {
    to: string;
    name: string;
    resetUrl: string;
  }): Promise<void>;
}
