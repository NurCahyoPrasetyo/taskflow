import { z } from "zod";
import { WORKSPACE_NAME_MAX_LENGTH } from "@/domain/entities/workspace";

const workspaceName = z
  .string()
  .trim()
  .min(1, "Nama workspace wajib diisi.")
  .max(
    WORKSPACE_NAME_MAX_LENGTH,
    `Nama workspace maksimal ${WORKSPACE_NAME_MAX_LENGTH} huruf.`,
  );

export const createWorkspaceSchema = z.object({ name: workspaceName });
export const renameWorkspaceSchema = z.object({ name: workspaceName });

export type CreateWorkspaceInput = z.input<typeof createWorkspaceSchema>;
export type RenameWorkspaceInput = z.input<typeof renameWorkspaceSchema>;

export type WorkspaceDto = { id: string; name: string; slug: string };
