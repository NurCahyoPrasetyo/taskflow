import { z } from "zod";
import {
  PROJECT_DESCRIPTION_MAX_LENGTH,
  PROJECT_NAME_MAX_LENGTH,
  PROJECT_URL_MAX_LENGTH,
} from "@/domain/entities/project";
import {
  PROJECT_ALIAS_MAX_LENGTH,
  PROJECT_ALIASES_MAX,
  parseProjectAliases,
} from "@/domain/value-objects/project-alias";
import {
  PROJECT_STATUSES,
  type ProjectStatus,
} from "@/domain/value-objects/project-status";
import { SLUG_MAX_LENGTH, slugify } from "@/domain/value-objects/slug";
import { optionalColor, optionalText } from "./form-fields";

export const projectNameSchema = z
  .string()
  .trim()
  .min(1, "Nama project wajib diisi.")
  .max(
    PROJECT_NAME_MAX_LENGTH,
    `Nama project maksimal ${PROJECT_NAME_MAX_LENGTH} huruf.`,
  );

const clientIdField = z.uuid("Pilih client.");
const projectIdField = z.uuid("Project tidak ditemukan.");

function isWebUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      (url.hostname.includes(".") || url.hostname === "localhost")
    );
  } catch {
    return false;
  }
}

/** Link pilihan; tanpa `https://` di depannya otomatis ditambahkan. */
const optionalUrl = z
  .string()
  .optional()
  .transform((value) => {
    const url = value?.trim();
    if (!url) return null;
    return /^[a-z][a-z0-9+.-]*:\/\//i.test(url) ? url : `https://${url}`;
  })
  .refine(
    (value) =>
      value === null ||
      (value.length <= PROJECT_URL_MAX_LENGTH && isWebUrl(value)),
    "Link belum benar, contoh: https://stage.contoh.com.",
  );

/** Alias dari form (teks dipisah koma/baris baru) atau daftar; dinormalkan dan unik. */
const aliasesField = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((value) =>
    parseProjectAliases(
      Array.isArray(value) ? value.join("\n") : (value ?? ""),
    ),
  )
  .refine(
    (aliases) =>
      aliases.every((alias) => alias.length <= PROJECT_ALIAS_MAX_LENGTH),
    `Setiap nama lain maksimal ${PROJECT_ALIAS_MAX_LENGTH} huruf.`,
  )
  .refine(
    (aliases) => aliases.length <= PROJECT_ALIASES_MAX,
    `Maksimal ${PROJECT_ALIASES_MAX} nama lain.`,
  );

const projectDetailFields = {
  description: optionalText(
    PROJECT_DESCRIPTION_MAX_LENGTH,
    `Deskripsi maksimal ${PROJECT_DESCRIPTION_MAX_LENGTH} huruf.`,
  ),
  color: optionalColor,
  repoUrl: optionalUrl,
  stageUrl: optionalUrl,
  prodUrl: optionalUrl,
  aliases: aliasesField,
};

export const createProjectSchema = z.object({
  clientId: clientIdField,
  name: projectNameSchema,
  /** Kosong = dibuat otomatis dari nama. Teks lain dirapikan menjadi huruf kecil dan "-". */
  slug: z
    .string()
    .optional()
    .transform((value) => slugify(value ?? "", "")),
  ...projectDetailFields,
});

export type CreateProjectInput = z.input<typeof createProjectSchema>;

export const updateProjectSchema = z.object({
  projectId: projectIdField,
  clientId: clientIdField,
  name: projectNameSchema,
  slug: z
    .string()
    .transform((value) => slugify(value, ""))
    .refine(
      (value) => value !== "",
      "Alamat halaman wajib diisi, contoh: website-toko.",
    ),
  ...projectDetailFields,
});

export type UpdateProjectInput = z.input<typeof updateProjectSchema>;

export const projectIdSchema = z.object({ projectId: projectIdField });

export type ProjectIdInput = z.input<typeof projectIdSchema>;

export const setProjectStatusSchema = projectIdSchema.extend({
  status: z.enum(PROJECT_STATUSES),
});

export type SetProjectStatusInput = z.input<typeof setProjectStatusSchema>;

export const projectSlugSchema = z.object({
  slug: z.string().trim().min(1).max(SLUG_MAX_LENGTH),
});

export type ProjectSlugInput = z.input<typeof projectSlugSchema>;

export const addProjectMemberSchema = projectIdSchema.extend({
  memberId: z.uuid("Pilih anggota."),
});

export type AddProjectMemberInput = z.input<typeof addProjectMemberSchema>;

export const removeProjectMemberSchema = projectIdSchema.extend({
  userId: z.string().trim().min(1).max(100),
});

export type RemoveProjectMemberInput = z.input<
  typeof removeProjectMemberSchema
>;

export type ProjectStatusFilter = ProjectStatus | "all";

// Filter datang dari URL: nilai kosong atau tidak dikenal diabaikan, bukan error.
export const listProjectsSchema = z.object({
  search: z
    .string()
    .trim()
    .max(100)
    .optional()
    .catch(undefined)
    .transform((value) => value || undefined),
  /** Bawaan: hanya project aktif. */
  status: z
    .enum(["active", "archived", "all"])
    .optional()
    .catch(undefined)
    .transform((value): ProjectStatusFilter => value ?? "active"),
});

/** Nilai mentah dari URL; yang tidak dikenal diabaikan. */
export type ListProjectsInput = { search?: string; status?: string };

/** Hasil singkat setelah tambah/ubah project. */
export type ProjectDto = {
  id: string;
  clientId: string;
  name: string;
  slug: string;
};

export type ProjectDetailDto = ProjectDto & {
  description: string | null;
  color: string | null;
  repoUrl: string | null;
  stageUrl: string | null;
  prodUrl: string | null;
  status: ProjectStatus;
  aliases: string[];
};

export type ProjectListItemDto = {
  id: string;
  name: string;
  slug: string;
  status: ProjectStatus;
  color: string | null;
  clientId: string;
  clientName: string;
  clientCode: string;
  clientColor: string | null;
};

/** Pilihan client di form project. */
export type ClientOptionDto = { id: string; code: string; name: string };

export type ProjectListDto = {
  /** False: user hanya melihat project tempat ia ditambahkan. */
  viewAll: boolean;
  projects: ProjectListItemDto[];
  filter: { search?: string; status: ProjectStatusFilter };
  /** Boleh menambah, mengubah, mengarsipkan, dan menghapus (`project.manage`). */
  canManage: boolean;
  /** Client aktif untuk form tambah project; kosong tanpa `project.manage`. */
  clientOptions: ClientOptionDto[];
};

export type ProjectMemberDto = { userId: string; name: string; email: string };

/** Anggota workspace aktif yang belum ditambahkan ke project. */
export type ProjectMemberOptionDto = {
  memberId: string;
  name: string;
  email: string;
};

export type ProjectPageDto = {
  project: ProjectDetailDto;
  client: { id: string; code: string; name: string; color: string | null };
  members: ProjectMemberDto[];
  /** Kosong tanpa `project.manage`. */
  memberOptions: ProjectMemberOptionDto[];
  /** Client aktif (+ client project ini) untuk form ubah; kosong tanpa `project.manage`. */
  clientOptions: ClientOptionDto[];
  canManage: boolean;
};
