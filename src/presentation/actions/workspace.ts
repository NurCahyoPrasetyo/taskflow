"use server";

import { refresh } from "next/cache";
import { renameWorkspaceSchema } from "@/application/dto/workspace";
import { renameWorkspace } from "@/lib/container";
import { getRequestContext } from "@/lib/request-context";
import { domainErrorMessage } from "../errors/domain-message";
import { fieldErrorsOf, formText, type FormState } from "./form-state";

export type WorkspaceNameState = FormState<"name">;

/** Pengaturan → ubah nama workspace. */
export async function renameWorkspaceAction(
  _previous: WorkspaceNameState,
  formData: FormData,
): Promise<WorkspaceNameState> {
  const values = { name: formText(formData, "name") };
  const parsed = renameWorkspaceSchema.safeParse(values);
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  const ctx = await getRequestContext();
  try {
    const { name, changed } = await renameWorkspace().execute(ctx, parsed.data);
    // Nama workspace juga tampil di sidebar, yang tidak dirender ulang saat navigasi.
    if (changed) refresh();
    return { success: "Nama workspace disimpan.", values: { name } };
  } catch (error) {
    const message = domainErrorMessage(error);
    if (message) return { error: message, values };
    throw error;
  }
}
