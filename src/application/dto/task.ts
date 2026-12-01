import { z } from "zod";
import { TASK_TITLE_MAX_LENGTH } from "@/domain/entities/task";

export const taskTitleSchema = z
  .string()
  .trim()
  .min(1, "Judul tugas wajib diisi.")
  .max(
    TASK_TITLE_MAX_LENGTH,
    `Judul tugas maksimal ${TASK_TITLE_MAX_LENGTH} huruf.`,
  );

export const createTaskSchema = z.object({
  projectId: z.uuid("Project tidak ditemukan."),
  title: taskTitleSchema,
});

export type CreateTaskInput = z.input<typeof createTaskSchema>;

export type TaskDto = {
  id: string;
  projectId: string;
  title: string;
  status: string;
};
