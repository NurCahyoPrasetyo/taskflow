/**
 * Token rahasia link undangan. Hanya `tokenHash` yang disimpan di database; token asli
 * hanya ada di link yang disalin admin.
 */
export interface InvitationTokens {
  generate(): { token: string; tokenHash: string };
  hash(token: string): string;
}
