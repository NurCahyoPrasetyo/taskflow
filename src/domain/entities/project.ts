export const PROJECT_NAME_MAX_LENGTH = 100;

export type Project = {
  id: string;
  workspaceId: string;
  clientId: string;
  name: string;
  slug: string;
};

/** Baris daftar project beserta nama client-nya. */
export type ProjectListItem = Project & { clientName: string };

/**
 * Project mana yang boleh dilihat user: semua project di workspace (`project.view_all`),
 * atau hanya project tempat ia ditambahkan sebagai project member.
 */
export type ProjectVisibility =
  { scope: "all" } | { scope: "member"; userId: string };
