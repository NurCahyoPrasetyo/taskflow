import { z } from "zod";
import { projectNameSchema } from "./project";
import { taskTitleSchema } from "./task";

export const setUpFirstProjectSchema = z.object({
  clientId: z.uuid("Client tidak ditemukan."),
  projectName: projectNameSchema,
  /** Boleh kosong: project dibuat tanpa tugas. */
  taskTitle: z
    .string()
    .trim()
    .transform((value) => value || undefined)
    .pipe(taskTitleSchema.optional())
    .optional(),
});

export type SetUpFirstProjectInput = z.input<typeof setUpFirstProjectSchema>;
