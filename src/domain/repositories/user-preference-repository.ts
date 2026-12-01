/** Preferensi pribadi tiap user (tabel `user_preference`). */
export interface UserPreferenceRepository {
  /** Versi What's New terakhir yang dibuka user, atau null bila belum pernah. */
  findLastSeenVersion(userId: string): Promise<string | null>;
  saveLastSeenVersion(userId: string, version: string): Promise<void>;
  /** Workspace yang dibuka saat user masuk, atau null bila belum dipilih. */
  findDefaultWorkspaceId(userId: string): Promise<string | null>;
  saveDefaultWorkspaceId(userId: string, workspaceId: string): Promise<void>;
}
