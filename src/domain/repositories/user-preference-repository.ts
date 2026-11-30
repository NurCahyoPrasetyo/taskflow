/** Preferensi pribadi tiap user (tabel `user_preference`). */
export interface UserPreferenceRepository {
  /** Versi What's New terakhir yang dibuka user, atau null bila belum pernah. */
  findLastSeenVersion(userId: string): Promise<string | null>;
  saveLastSeenVersion(userId: string, version: string): Promise<void>;
}
