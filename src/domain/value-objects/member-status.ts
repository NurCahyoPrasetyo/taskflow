export const MEMBER_STATUSES = ["active", "inactive"] as const;

export type MemberStatus = (typeof MEMBER_STATUSES)[number];
