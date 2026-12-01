import type { Member, MemberDetails, Membership } from "../entities/member";
import type { MemberStatus } from "../value-objects/member-status";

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
  /** Anggota aktif dulu, lalu yang nonaktif; masing-masing urut nama. */
  list(workspaceId: string): Promise<MemberDetails[]>;
  findById(workspaceId: string, id: string): Promise<MemberDetails | null>;
  findByUserId(workspaceId: string, userId: string): Promise<Member | null>;
  /** Email dibandingkan tanpa beda huruf besar/kecil. */
  findByEmail(workspaceId: string, email: string): Promise<Member | null>;
  /** Anggota aktif ber-role Owner bawaan. */
  countActiveOwners(workspaceId: string): Promise<number>;
  update(
    workspaceId: string,
    id: string,
    changes: Partial<{ roleId: string; status: MemberStatus }>,
  ): Promise<void>;
}
