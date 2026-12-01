"use server";

import { refresh } from "next/cache";
import {
  createProjectSchema,
  updateProjectSchema,
} from "@/application/dto/project";
import type { ProjectStatus } from "@/domain/value-objects/project-status";
import {
  ConflictError,
  ProjectAliasTakenError,
} from "@/domain/errors/domain-error";
import {
  addProjectMember,
  createProject,
  deleteProject,
  removeProjectMember,
  restoreProject,
  setProjectStatus,
  updateProject,
} from "@/lib/container";
import { getRequestContext } from "@/lib/request-context";
import { domainErrorMessage } from "../errors/domain-message";
import { fieldErrorsOf, formText, type FormState } from "./form-state";

export type ProjectField =
  | "clientId"
  | "name"
  | "slug"
  | "description"
  | "color"
  | "repoUrl"
  | "stageUrl"
  | "prodUrl"
  | "aliases";
export type ProjectFormState = FormState<ProjectField> & {
  /** Alamat project setelah tersimpan; halaman pindah bila alamatnya berubah. */
  slug?: string;
};
export type ProjectActionResult = { error?: string; success?: string };

const SLUG_TAKEN = "Alamat ini sudah dipakai project lain. Pilih yang lain.";
const FIELDS: ProjectField[] = [
  "clientId",
  "name",
  "slug",
  "description",
  "color",
  "repoUrl",
  "stageUrl",
  "prodUrl",
  "aliases",
];

/** Hasil aksi tanpa form: pesan ramah untuk error domain, error lain dilempar. */
async function attempt(
  work: () => Promise<string>,
): Promise<ProjectActionResult> {
  try {
    return { success: await work() };
  } catch (error) {
    const message = domainErrorMessage(error);
    if (message) return { error: message };
    throw error;
  }
}

/**
 * Panel tambah/ubah project. `projectId` null = tambah, diikat dengan `bind` di form.
 * Nilai mentah dikirim ke use case, yang memvalidasi ulang dengan skema yang sama.
 */
export async function saveProjectAction(
  projectId: string | null,
  _previous: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const values = Object.fromEntries(
    FIELDS.map((field) => [field, formText(formData, field)]),
  ) as Record<ProjectField, string>;
  const parsed = projectId
    ? updateProjectSchema.safeParse({ ...values, projectId })
    : createProjectSchema.safeParse(values);
  if (!parsed.success) {
    const { projectId: projectError, ...fieldErrors } = fieldErrorsOf<
      ProjectField | "projectId"
    >(parsed.error);
    return { error: projectError, fieldErrors, values };
  }

  const ctx = await getRequestContext();
  try {
    if (projectId) {
      const { project, changed } = await updateProject().execute(ctx, {
        ...values,
        projectId,
      });
      if (!changed) {
        return { success: "Tidak ada perubahan.", values, slug: project.slug };
      }
      refresh();
      return {
        success: `Project "${project.name}" disimpan.`,
        values,
        slug: project.slug,
      };
    }
    const project = await createProject().execute(ctx, values);
    refresh();
    return {
      success: `Project "${project.name}" ditambahkan.`,
      slug: project.slug,
    };
  } catch (error) {
    if (error instanceof ProjectAliasTakenError) {
      return {
        fieldErrors: {
          aliases: `Nama lain "${error.alias}" sudah dipakai project lain.`,
        },
        values,
      };
    }
    if (error instanceof ConflictError) {
      return { fieldErrors: { slug: SLUG_TAKEN }, values };
    }
    const message = domainErrorMessage(error);
    if (message) return { error: message, values };
    throw error;
  }
}

/** Arsipkan atau aktifkan lagi project. */
export async function setProjectStatusAction(
  projectId: string,
  status: ProjectStatus,
): Promise<ProjectActionResult> {
  const ctx = await getRequestContext();
  return attempt(async () => {
    await setProjectStatus().execute(ctx, { projectId, status });
    refresh();
    return status === "archived"
      ? "Project diarsipkan."
      : "Project diaktifkan lagi.";
  });
}

/** Hapus project (bisa diurungkan lewat `restoreProjectAction`). */
export async function deleteProjectAction(
  projectId: string,
): Promise<ProjectActionResult> {
  const ctx = await getRequestContext();
  return attempt(async () => {
    await deleteProject().execute(ctx, { projectId });
    return "Project dihapus.";
  });
}

/** Tombol Urungkan setelah hapus project. */
export async function restoreProjectAction(
  projectId: string,
): Promise<ProjectActionResult> {
  const ctx = await getRequestContext();
  return attempt(async () => {
    await restoreProject().execute(ctx, { projectId });
    refresh();
    return "Project dipulihkan.";
  });
}

/** Tambahkan anggota workspace ke project. */
export async function addProjectMemberAction(
  projectId: string,
  memberId: string,
): Promise<ProjectActionResult> {
  if (!memberId) return { error: "Pilih anggota yang akan ditambahkan." };
  const ctx = await getRequestContext();
  return attempt(async () => {
    const { name } = await addProjectMember().execute(ctx, {
      projectId,
      memberId,
    });
    refresh();
    return `${name} ditambahkan ke project.`;
  });
}

/** Keluarkan user dari project. */
export async function removeProjectMemberAction(
  projectId: string,
  userId: string,
): Promise<ProjectActionResult> {
  const ctx = await getRequestContext();
  return attempt(async () => {
    const { name } = await removeProjectMember().execute(ctx, {
      projectId,
      userId,
    });
    refresh();
    return `${name} dikeluarkan dari project.`;
  });
}
