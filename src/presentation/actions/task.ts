"use server";

import { refresh } from "next/cache";
import { ZodError } from "zod";
import { createTaskSchema, updateTaskSchema } from "@/application/dto/task";
import {
  NotFoundError,
  QuickAddProjectRequiredError,
} from "@/domain/errors/domain-error";
import type { TaskStatus } from "@/domain/value-objects/task-status";
import {
  addChecklistItem,
  changeTaskStatus,
  createTask,
  deleteChecklistItem,
  deleteTask,
  moveChecklistItem,
  quickAddTask,
  restoreTask,
  undoTaskStatusChange,
  updateChecklistItem,
  updateTask,
} from "@/lib/container";
import { getRequestContext } from "@/lib/request-context";
import { taskPath } from "@/lib/routes";
import { domainErrorMessage } from "../errors/domain-message";
import { fieldErrorsOf, formText, type FormState } from "./form-state";

export type TaskField =
  "title" | "description" | "priority" | "dueDate" | "assigneeId" | "labelIds";
export type TaskFormState = FormState<TaskField>;
export type TaskActionResult = { error?: string; success?: string };

/** Hasil aksi tanpa form: pesan ramah untuk error domain, error lain dilempar. */
async function attempt(work: () => Promise<string>): Promise<TaskActionResult> {
  try {
    return { success: await work() };
  } catch (error) {
    const message = domainErrorMessage(error);
    if (message) return { error: message };
    throw error;
  }
}

/** Form tambah tugas di halaman project; `projectId` diikat dengan `bind`. */
export async function createTaskAction(
  projectId: string,
  _previous: TaskFormState,
  formData: FormData,
): Promise<TaskFormState> {
  const values = {
    title: formText(formData, "title"),
    priority: formText(formData, "priority"),
    dueDate: formText(formData, "dueDate"),
  };
  const parsed = createTaskSchema.safeParse({ ...values, projectId });
  if (!parsed.success) {
    const { projectId: projectError, ...fieldErrors } = fieldErrorsOf<
      TaskField | "projectId"
    >(parsed.error);
    return { error: projectError, fieldErrors, values };
  }

  const ctx = await getRequestContext();
  try {
    const task = await createTask().execute(ctx, { ...values, projectId });
    refresh();
    return { success: `Tugas "${task.title}" ditambahkan.` };
  } catch (error) {
    const message = domainErrorMessage(error);
    if (message) return { error: message, values };
    throw error;
  }
}

export type QuickAddActionResult = {
  error?: string;
  /** Teks tidak menunjuk satu project: pengguna perlu memilih project. */
  needsProject?: boolean;
  success?: string;
  /** Catatan tambahan, misal label yang tidak dipasang. */
  note?: string;
  /** Halaman tugas baru (panel detail terbuka). */
  taskHref?: string;
};

/** Quick add: satu baris teks, `projectId` = project pilihan pengguna (boleh kosong). */
export async function quickAddTaskAction(
  text: string,
  projectId: string | null,
): Promise<QuickAddActionResult> {
  const ctx = await getRequestContext();
  try {
    const result = await quickAddTask().execute(ctx, { text, projectId });
    refresh();
    const skipped = result.skippedLabels.map((name) => `#${name}`).join(", ");
    return {
      success: `Tugas "${result.task.title}" ditambahkan ke ${result.projectName}.`,
      note: skipped
        ? `Label ${skipped} belum ada, jadi tidak dipasang. Minta Owner atau Admin menambahkannya.`
        : undefined,
      taskHref: taskPath(result.projectSlug, result.task.id),
    };
  } catch (error) {
    // Judul kosong, terlalu panjang, dsb. dari validasi input.
    if (error instanceof ZodError) {
      return { error: error.issues[0]?.message ?? "Isian belum benar." };
    }
    const message = domainErrorMessage(error);
    if (message) {
      return {
        error: message,
        needsProject: error instanceof QuickAddProjectRequiredError,
      };
    }
    throw error;
  }
}

/** Form detail tugas (isian + label); `taskId` diikat dengan `bind`. */
export async function saveTaskAction(
  taskId: string,
  _previous: TaskFormState,
  formData: FormData,
): Promise<TaskFormState> {
  const values = {
    title: formText(formData, "title"),
    description: formText(formData, "description"),
    priority: formText(formData, "priority"),
    dueDate: formText(formData, "dueDate"),
    assigneeId: formText(formData, "assigneeId"),
  };
  const labelIds = formData
    .getAll("labelIds")
    .filter((value): value is string => typeof value === "string");
  const input = { ...values, taskId, labelIds };
  const parsed = updateTaskSchema.safeParse(input);
  if (!parsed.success) {
    const { taskId: taskError, ...fieldErrors } = fieldErrorsOf<
      TaskField | "taskId"
    >(parsed.error);
    return { error: taskError, fieldErrors, values };
  }

  const ctx = await getRequestContext();
  try {
    const { changed } = await updateTask().execute(ctx, input);
    if (!changed) return { success: "Tidak ada perubahan.", values };
    refresh();
    return { success: "Tugas disimpan.", values };
  } catch (error) {
    if (error instanceof NotFoundError && error.entity === "member") {
      return {
        fieldErrors: {
          assigneeId: "Pilih anggota workspace yang masih aktif.",
        },
        values,
      };
    }
    const message = domainErrorMessage(error);
    if (message) return { error: message, values };
    throw error;
  }
}

/** Pindah status; `changed` false bila statusnya memang sudah sama (tanpa toast Urungkan). */
export async function changeTaskStatusAction(
  taskId: string,
  status: TaskStatus,
): Promise<TaskActionResult & { changed?: boolean }> {
  const ctx = await getRequestContext();
  try {
    const moved = await changeTaskStatus().execute(ctx, { taskId, status });
    if (moved.changed) refresh();
    return { success: `"${moved.title}" dipindah.`, changed: moved.changed };
  } catch (error) {
    const message = domainErrorMessage(error);
    if (message) return { error: message };
    throw error;
  }
}

/** Tombol Urungkan setelah pindah status. */
export async function undoTaskStatusAction(
  taskId: string,
): Promise<TaskActionResult> {
  const ctx = await getRequestContext();
  return attempt(async () => {
    const { title } = await undoTaskStatusChange().execute(ctx, { taskId });
    refresh();
    return `Status "${title}" dikembalikan.`;
  });
}

/** Hapus tugas (bisa diurungkan lewat `restoreTaskAction`). */
export async function deleteTaskAction(
  taskId: string,
): Promise<TaskActionResult> {
  const ctx = await getRequestContext();
  return attempt(async () => {
    const { title } = await deleteTask().execute(ctx, { taskId });
    refresh();
    return `Tugas "${title}" dihapus.`;
  });
}

/** Tombol Urungkan setelah hapus tugas. */
export async function restoreTaskAction(
  taskId: string,
): Promise<TaskActionResult> {
  const ctx = await getRequestContext();
  return attempt(async () => {
    const { title } = await restoreTask().execute(ctx, { taskId });
    refresh();
    return `Tugas "${title}" dipulihkan.`;
  });
}

export async function addChecklistItemAction(
  taskId: string,
  title: string,
): Promise<TaskActionResult> {
  if (!title.trim()) return { error: "Isi poin checklist dulu." };
  const ctx = await getRequestContext();
  return attempt(async () => {
    await addChecklistItem().execute(ctx, { taskId, title });
    refresh();
    return "Poin ditambahkan.";
  });
}

export async function toggleChecklistItemAction(
  taskId: string,
  itemId: string,
  isDone: boolean,
): Promise<TaskActionResult> {
  const ctx = await getRequestContext();
  return attempt(async () => {
    await updateChecklistItem().execute(ctx, { taskId, itemId, isDone });
    refresh();
    return isDone ? "Poin dicentang." : "Centang dihapus.";
  });
}

export async function moveChecklistItemAction(
  taskId: string,
  itemId: string,
  direction: "up" | "down",
): Promise<TaskActionResult> {
  const ctx = await getRequestContext();
  return attempt(async () => {
    await moveChecklistItem().execute(ctx, { taskId, itemId, direction });
    refresh();
    return "Urutan disimpan.";
  });
}

export async function deleteChecklistItemAction(
  taskId: string,
  itemId: string,
): Promise<TaskActionResult> {
  const ctx = await getRequestContext();
  return attempt(async () => {
    await deleteChecklistItem().execute(ctx, { taskId, itemId });
    refresh();
    return "Poin dihapus.";
  });
}
