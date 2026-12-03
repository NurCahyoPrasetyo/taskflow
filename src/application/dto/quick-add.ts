import { z } from "zod";
import type { LabelDto } from "./label";
import type { TaskDto } from "./task";

export const QUICK_ADD_TEXT_MAX_LENGTH = 500;

export const quickAddTaskSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Tulis tugasnya dulu.")
    .max(
      QUICK_ADD_TEXT_MAX_LENGTH,
      `Maksimal ${QUICK_ADD_TEXT_MAX_LENGTH} huruf.`,
    ),
  /** Project pilihan pengguna; kosong = dikenali dari teks. */
  projectId: z
    .uuid("Project tidak ditemukan.")
    .nullish()
    .transform((value) => value ?? null),
});
export type QuickAddTaskInput = z.input<typeof quickAddTaskSchema>;

/** Project aktif yang bisa dituju quick add, dengan nama-nama yang bisa diketik. */
export type QuickAddProjectDto = {
  id: string;
  name: string;
  slug: string;
  color: string | null;
  clientCode: string;
  clientColor: string | null;
  aliases: string[];
};

/** Data untuk pratinjau quick add di browser. */
export type QuickAddOptionsDto = {
  canCreate: boolean;
  projects: QuickAddProjectDto[];
  labels: LabelDto[];
  /** Label yang belum ada dibuat otomatis (butuh izin kelola workspace). */
  canCreateLabels: boolean;
};

export type QuickAddResultDto = {
  task: TaskDto;
  projectName: string;
  projectSlug: string;
  /** Label yang baru dibuat karena belum ada. */
  createdLabels: string[];
  /** Label yang belum ada dan tidak boleh dibuat user, jadi tidak dipasang. */
  skippedLabels: string[];
};
