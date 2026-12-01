"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { inviteMemberSchema } from "@/application/dto/member";
import { ConflictError } from "@/domain/errors/domain-error";
import type { MemberStatus } from "@/domain/value-objects/member-status";
import {
  acceptInvitation,
  changeMemberRole,
  inviteMember,
  revokeInvitation,
  setMemberStatus,
} from "@/lib/container";
import { getRequestContext, getUserContext } from "@/lib/request-context";
import { APP_HOME_PATH, invitePath } from "@/lib/routes";
import { domainErrorMessage } from "../errors/domain-message";
import { fieldErrorsOf, formText, type FormState } from "./form-state";

export type InviteMemberState = FormState<"email" | "roleId"> & {
  /** Path `/invite/<token>`; browser menambahkan alamat situs sebelum ditampilkan. */
  invitePath?: string;
};
export type MemberActionResult = { error?: string; success?: string };

/** Hasil aksi tanpa form: pesan ramah untuk error domain, error lain dilempar. */
async function attempt(
  work: () => Promise<string>,
): Promise<MemberActionResult> {
  try {
    return { success: await work() };
  } catch (error) {
    const message = domainErrorMessage(error);
    if (message) return { error: message };
    throw error;
  }
}

/** Pengaturan → Anggota → undang: menghasilkan link yang disalin admin. */
export async function inviteMemberAction(
  _previous: InviteMemberState,
  formData: FormData,
): Promise<InviteMemberState> {
  const values = {
    email: formText(formData, "email"),
    roleId: formText(formData, "roleId"),
  };
  const parsed = inviteMemberSchema.safeParse(values);
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  const ctx = await getRequestContext();
  try {
    const invitation = await inviteMember().execute(ctx, parsed.data);
    refresh();
    return {
      success: `Link undangan untuk ${invitation.email} (${invitation.roleName}) siap. Salin lalu kirim lewat WhatsApp atau email. Berlaku 7 hari.`,
      invitePath: invitePath(invitation.token),
      // Email dikosongkan agar bisa langsung mengundang orang berikutnya.
      values: { email: "", roleId: values.roleId },
    };
  } catch (error) {
    if (error instanceof ConflictError) {
      return {
        fieldErrors: { email: "Email ini sudah menjadi anggota workspace." },
        values,
      };
    }
    const message = domainErrorMessage(error);
    if (message) return { error: message, values };
    throw error;
  }
}

export async function revokeInvitationAction(
  invitationId: string,
): Promise<MemberActionResult> {
  const ctx = await getRequestContext();
  const result = await attempt(async () => {
    await revokeInvitation().execute(ctx, { invitationId });
    return "Undangan dibatalkan.";
  });
  if (result.success) refresh();
  return result;
}

export async function changeMemberRoleAction(
  memberId: string,
  roleId: string,
): Promise<MemberActionResult> {
  const ctx = await getRequestContext();
  const result = await attempt(async () => {
    const { changed } = await changeMemberRole().execute(ctx, {
      memberId,
      roleId,
    });
    return changed ? "Role disimpan." : "Tidak ada perubahan.";
  });
  if (result.success) refresh();
  return result;
}

export async function setMemberStatusAction(
  memberId: string,
  status: MemberStatus,
): Promise<MemberActionResult> {
  const ctx = await getRequestContext();
  const result = await attempt(async () => {
    await setMemberStatus().execute(ctx, { memberId, status });
    return status === "active"
      ? "Anggota diaktifkan lagi."
      : "Anggota dinonaktifkan.";
  });
  if (result.success) refresh();
  return result;
}

const JOIN_CONFLICT_MESSAGES: Record<string, string> = {
  user: "Kamu sudah menjadi anggota workspace ini.",
  workspace:
    "Akunmu sudah tergabung di workspace lain. Untuk saat ini satu akun hanya bisa memakai satu workspace.",
};

/** Halaman `/invite/[token]`: bergabung lalu langsung ke Hari Ini. */
export async function acceptInvitationAction(
  token: string,
): Promise<MemberActionResult> {
  const ctx = await getUserContext();
  try {
    await acceptInvitation().execute(ctx, { token });
  } catch (error) {
    if (error instanceof ConflictError) {
      return { error: JOIN_CONFLICT_MESSAGES[error.field] };
    }
    const message = domainErrorMessage(error);
    if (message) return { error: message };
    throw error;
  }
  redirect(APP_HOME_PATH);
}
