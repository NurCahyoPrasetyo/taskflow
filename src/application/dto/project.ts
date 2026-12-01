import { z } from "zod";
import { PROJECT_NAME_MAX_LENGTH } from "@/domain/entities/project";

export const projectNameSchema = z
  .string()
  .trim()
  .min(1, "Nama project wajib diisi.")
  .max(
    PROJECT_NAME_MAX_LENGTH,
    `Nama project maksimal ${PROJECT_NAME_MAX_LENGTH} huruf.`,
  );

export const createProjectSchema = z.object({
  clientId: z.uuid("Client tidak ditemukan."),
  name: projectNameSchema,
});

export type CreateProjectInput = z.input<typeof createProjectSchema>;

export type ProjectDto = {
  id: string;
  clientId: string;
  name: string;
  slug: string;
};
