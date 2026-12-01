import type { ProjectStatus } from "../value-objects/project-status";

export const PROJECT_NAME_MAX_LENGTH = 100;

export type Project = {
  id: string;
  workspaceId: string;
  clientId: string;
  name: string;
  slug: string;
  status: ProjectStatus;
};

/** Baris daftar project beserta nama client-nya. */
export type ProjectListItem = Project & { clientName: string };

/** Filter tambahan daftar project, misal project milik satu client di detail client. */
export type ProjectListFilter = { clientId?: string };

/**
 * Project mana yang boleh dilihat user: semua project di workspace (`project.view_all`),
 * atau hanya project tempat ia ditambahkan sebagai project member.
 */
export type ProjectVisibility =
  { scope: "all" } | { scope: "member"; userId: string };
