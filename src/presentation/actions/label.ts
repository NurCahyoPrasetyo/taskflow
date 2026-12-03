"use server";

import { refresh } from "next/cache";
import { createLabelSchema, updateLabelSchema } from "@/application/dto/label";
import { ConflictError } from "@/domain/errors/domain-error";
import { createLabel, deleteLabel, updateLabel } from "@/lib/container";
import { getRequestContext } from "@/lib/request-context";
import { domainErrorMessage } from "../errors/domain-message";
import { fieldErrorsOf, formText, type FormState } from "./form-state";

export type LabelFormState = FormState<"name" | "color">;
export type LabelActionResult = { error?: string; success?: string };

const NAME_TAKEN = "Nama label sudah dipakai. Pilih nama lain.";

/** Pengaturan → Label → tambah label. */
export async function createLabelAction(
  _previous: LabelFormState,
  formData: FormData,
): Promise<LabelFormState> {
  const values = {
    name: formText(formData, "name"),
    color: formText(formData, "color"),
  };
  const parsed = createLabelSchema.safeParse(values);
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  const ctx = await getRequestContext();
  try {
    const label = await createLabel().execute(ctx, values);
    refresh();
    // Form dikosongkan agar bisa langsung menambah label berikutnya.
    return {
      success: `Label "${label.name}" ditambahkan.`,
      values: { name: "", color: "" },
    };
  } catch (error) {
    if (error instanceof ConflictError) {
      return { fieldErrors: { name: NAME_TAKEN }, values };
    }
    const message = domainErrorMessage(error);
    if (message) return { error: message, values };
    throw error;
  }
}

/** Ganti nama/warna label; `labelId` diikat dengan `bind`. */
export async function updateLabelAction(
  labelId: string,
  _previous: LabelFormState,
  formData: FormData,
): Promise<LabelFormState> {
  const values = {
    name: formText(formData, "name"),
    color: formText(formData, "color"),
  };
  const parsed = updateLabelSchema.safeParse({ ...values, labelId });
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  const ctx = await getRequestContext();
  try {
    const { changed } = await updateLabel().execute(ctx, {
      ...values,
      labelId,
    });
    if (!changed) return { success: "Tidak ada perubahan.", values };
    refresh();
    return { success: "Label disimpan.", values };
  } catch (error) {
    if (error instanceof ConflictError) {
      return { fieldErrors: { name: NAME_TAKEN }, values };
    }
    const message = domainErrorMessage(error);
    if (message) return { error: message, values };
    throw error;
  }
}

/** Hapus permanen label (dengan dialog konfirmasi di UI). */
export async function deleteLabelAction(
  labelId: string,
): Promise<LabelActionResult> {
  const ctx = await getRequestContext();
  try {
    await deleteLabel().execute(ctx, { labelId });
    refresh();
    return { success: "Label dihapus." };
  } catch (error) {
    const message = domainErrorMessage(error);
    if (message) return { error: message };
    throw error;
  }
}
