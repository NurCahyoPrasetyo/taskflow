import { createHash, randomBytes } from "node:crypto";
import type { InvitationTokens } from "@/application/ports/invitation-tokens";

/**
 * Token 32 byte acak (base64url, 43 karakter) untuk link undangan. Database hanya
 * menyimpan SHA-256-nya, jadi bocornya isi database tidak membuka link yang masih berlaku.
 */
export class CryptoInvitationTokens implements InvitationTokens {
  generate() {
    const token = randomBytes(32).toString("base64url");
    return { token, tokenHash: this.hash(token) };
  }

  hash(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }
}
