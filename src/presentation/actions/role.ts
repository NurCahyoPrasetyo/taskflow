"use server";

import { refresh } from "next/cache";
import {
  createRoleSchema,
  renameRoleSchema,
  type UpdateRolePermissionsInput,
} from "@/application/dto/role";
import { ConflictError } from "@/domain/errors/domain-error";
import {
  createRole,
  deleteRole,
  renameRole,
  updateRolePermissions,
} from "@/lib/container";
import { getRequestContext } from "@/lib/request-context";
import { domainErrorMessage } from "../errors/domain-message";
import { fieldErrorsOf, formText, type FormState } from "./form-state";

export type RoleNameState = FormState<"name">;
export type RoleActionResult = { error?: string; success?: string };

const NAME_TAKEN = "Nama role sudah dipakai. Pilih nama lain.";

/** Pengaturan → Role → tambah role custom. */
export async function createRoleAction(
  _previous: RoleNameState,
  formData: FormData,
): Promise<RoleNameState> {
  const values = { name: formText(formData, "name") };
  const parsed = createRoleSchema.safeParse(values);
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  const ctx = await getRequestContext();
  try {
    const role = await createRole().execute(ctx, parsed.data);
    refresh();
    // Form dikosongkan agar bisa langsung menambah role berikutnya.
    return {
      success: `Role "${role.name}" ditambahkan. Centang aksesnya di tabel.`,
      values: { name: "" },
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

/** Ganti nama role custom; `roleId` diikat dengan `bind` di form. */
export async function renameRoleAction(
  roleId: string,
  _previous: RoleNameState,
  formData: FormData,
): Promise<RoleNameState> {
  const values = { name: formText(formData, "name") };
  const parsed = renameRoleSchema.safeParse({ roleId, ...values });
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  const ctx = await getRequestContext();
  try {
    const { name, changed } = await renameRole().execute(ctx, parsed.data);
    if (changed) refresh();
    return { success: "Nama role disimpan.", values: { name } };
  } catch (error) {
    if (error instanceof ConflictError) {
      return { fieldErrors: { name: NAME_TAKEN }, values };
    }
    const message = domainErrorMessage(error);
    if (message) return { error: message, values };
    throw error;
  }
}

/** Simpan tabel centang: hanya role yang diubah yang dikirim. */
export async function saveRolePermissionsAction(
  roles: UpdateRolePermissionsInput["roles"],
): Promise<RoleActionResult> {
  if (roles.length === 0) return { success: "Tidak ada perubahan." };

  const ctx = await getRequestContext();
  try {
    // Isi dari browser divalidasi ulang skema use case (kode tak dikenal ditolak).
    await updateRolePermissions().execute(ctx, { roles });
    refresh();
    return { success: "Akses role disimpan." };
  } catch (error) {
    const message = domainErrorMessage(error);
    if (message) return { error: message };
    throw error;
  }
}

/** Hapus permanen role custom yang tidak dipakai. */
export async function deleteRoleAction(
  roleId: string,
): Promise<RoleActionResult> {
  const ctx = await getRequestContext();
  try {
    await deleteRole().execute(ctx, { roleId });
    refresh();
    return { success: "Role dihapus." };
  } catch (error) {
    const message = domainErrorMessage(error);
    if (message) return { error: message };
    throw error;
  }
}
