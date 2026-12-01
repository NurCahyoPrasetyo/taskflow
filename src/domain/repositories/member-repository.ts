import type { Member, Membership } from "../entities/member";

export interface MemberRepository {
  create(
    input: Pick<Member, "workspaceId" | "userId" | "roleId">,
  ): Promise<Member>;
  /**
   * Keanggotaan aktif user: di `preferredWorkspaceId` bila ia anggota aktif di sana,
   * selain itu workspace yang paling awal ia ikuti. Null bila belum punya workspace.
   */
  findActiveMembership(
    userId: string,
    preferredWorkspaceId: string | null,
  ): Promise<Membership | null>;
  /** Semua anggota workspace (aktif maupun tidak) dengan nama, urut nama. */
  listUsers(workspaceId: string): Promise<{ userId: string; name: string }[]>;
}
