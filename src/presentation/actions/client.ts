"use server";

import { refresh } from "next/cache";
import {
  createClientSchema,
  updateClientSchema,
} from "@/application/dto/client";
import { ConflictError } from "@/domain/errors/domain-error";
import {
  createClient,
  deleteClient,
  restoreClient,
  setClientStatus,
  updateClient,
} from "@/lib/container";
import { getRequestContext } from "@/lib/request-context";
import { domainErrorMessage } from "../errors/domain-message";
import { fieldErrorsOf, formText, type FormState } from "./form-state";

export type ClientField =
  "name" | "code" | "picName" | "email" | "phone" | "color" | "notes";
export type ClientFormState = FormState<ClientField>;
export type ClientActionResult = { error?: string; success?: string };

const CODE_TAKEN = "Kode ini sudah dipakai client lain.";
const FIELDS: ClientField[] = [
  "name",
  "code",
  "picName",
  "email",
  "phone",
  "color",
  "notes",
];

/** Hasil aksi tanpa form: pesan ramah untuk error domain, error lain dilempar. */
async function attempt(
  work: () => Promise<string>,
): Promise<ClientActionResult> {
  try {
    return { success: await work() };
  } catch (error) {
    const message = domainErrorMessage(error);
    if (message) return { error: message };
    throw error;
  }
}

/**
 * Panel tambah/ubah client. `clientId` null = tambah, diikat dengan `bind` di form.
 * Nilai mentah dikirim ke use case, yang memvalidasi ulang dengan skema yang sama.
 */
export async function saveClientAction(
  clientId: string | null,
  _previous: ClientFormState,
  formData: FormData,
): Promise<ClientFormState> {
  const values = Object.fromEntries(
    FIELDS.map((field) => [field, formText(formData, field)]),
  ) as Record<ClientField, string>;
  const parsed = clientId
    ? updateClientSchema.safeParse({ ...values, clientId })
    : createClientSchema.safeParse(values);
  if (!parsed.success) {
    const { clientId: clientError, ...fieldErrors } = fieldErrorsOf<
      ClientField | "clientId"
    >(parsed.error);
    return { error: clientError, fieldErrors, values };
  }

  const ctx = await getRequestContext();
  try {
    if (clientId) {
      const { client, changed } = await updateClient().execute(ctx, {
        ...values,
        clientId,
      });
      if (!changed) return { success: "Tidak ada perubahan.", values };
      refresh();
      return { success: `Client "${client.name}" disimpan.`, values };
    }
    const client = await createClient().execute(ctx, values);
    refresh();
    return { success: `Client "${client.name}" (${client.code}) ditambahkan.` };
  } catch (error) {
    if (error instanceof ConflictError) {
      return { fieldErrors: { code: CODE_TAKEN }, values };
    }
    const message = domainErrorMessage(error);
    if (message) return { error: message, values };
    throw error;
  }
}

/** Nonaktifkan atau aktifkan lagi client. */
export async function setClientStatusAction(
  clientId: string,
  isActive: boolean,
): Promise<ClientActionResult> {
  const ctx = await getRequestContext();
  return attempt(async () => {
    await setClientStatus().execute(ctx, { clientId, isActive });
    refresh();
    return isActive ? "Client diaktifkan lagi." : "Client dinonaktifkan.";
  });
}

/** Hapus client (bisa diurungkan lewat `restoreClientAction`). */
export async function deleteClientAction(
  clientId: string,
): Promise<ClientActionResult> {
  const ctx = await getRequestContext();
  return attempt(async () => {
    await deleteClient().execute(ctx, { clientId });
    return "Client dihapus.";
  });
}

/** Tombol Urungkan setelah hapus client. */
export async function restoreClientAction(
  clientId: string,
): Promise<ClientActionResult> {
  const ctx = await getRequestContext();
  return attempt(async () => {
    await restoreClient().execute(ctx, { clientId });
    refresh();
    return "Client dipulihkan.";
  });
}
