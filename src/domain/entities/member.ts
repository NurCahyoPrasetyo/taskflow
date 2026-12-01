import type { MemberStatus } from "../value-objects/member-status";

export type Member = {
  id: string;
  workspaceId: string;
  userId: string;
  roleId: string;
  status: MemberStatus;
};

/** Keanggotaan aktif user di satu workspace beserta role-nya; dasar `RequestContext`. */
export type Membership = {
  memberId: string;
  workspaceId: string;
  workspaceName: string;
  roleId: string;
  roleName: string;
  roleIsSystem: boolean;
  /** Isi kolom `role.permissions` apa adanya; pakai `effectivePermissions` untuk memakainya. */
  rolePermissions: string[];
};
