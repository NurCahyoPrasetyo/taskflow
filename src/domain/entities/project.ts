import type { ProjectStatus } from "../value-objects/project-status";

export const PROJECT_NAME_MAX_LENGTH = 100;
export const PROJECT_DESCRIPTION_MAX_LENGTH = 2000;
export const PROJECT_URL_MAX_LENGTH = 500;

/** Isian project yang bisa diubah pengguna; teks kosong disimpan sebagai null. */
export type ProjectFields = {
  clientId: string;
  name: string;
  /** Bagian alamat halaman project, unik per workspace. */
  slug: string;
  description: string | null;
  color: string | null;
  repoUrl: string | null;
  stageUrl: string | null;
  prodUrl: string | null;
};

export type Project = ProjectFields & {
  id: string;
  workspaceId: string;
  status: ProjectStatus;
};

/** Baris daftar project beserta client-nya. */
export type ProjectListItem = Project & {
  clientName: string;
  clientCode: string;
  clientColor: string | null;
};

/** Filter tambahan daftar project. */
export type ProjectListFilter = {
  /** Project milik satu client, misal di detail client. */
  clientId?: string;
  status?: ProjectStatus;
  /** Dicocokkan ke nama, alamat (slug), dan alias tanpa beda huruf besar/kecil. */
  search?: string;
};

/** User yang ditambahkan ke project (`project_member`). */
export type ProjectMember = { userId: string; name: string; email: string };

/**
 * Project mana yang boleh dilihat user: semua project di workspace (`project.view_all`),
 * atau hanya project tempat ia ditambahkan sebagai project member.
 */
export type ProjectVisibility =
  { scope: "all" } | { scope: "member"; userId: string };

/** Field yang dicatat di log aktivitas (semua isian + alias; tanpa alias = null). */
export function projectSnapshot(
  project: ProjectFields,
  aliases: readonly string[],
): Record<string, unknown> {
  return {
    clientId: project.clientId,
    name: project.name,
    slug: project.slug,
    description: project.description,
    color: project.color,
    repoUrl: project.repoUrl,
    stageUrl: project.stageUrl,
    prodUrl: project.prodUrl,
    aliases: aliases.length > 0 ? [...aliases] : null,
  };
}
