import { z } from "zod";
import { ROLE_NAME_MAX_LENGTH } from "@/domain/entities/role";
import {
  PERMISSIONS,
  type Permission,
} from "@/domain/value-objects/permission";

export const roleNameSchema = z
  .string()
  .trim()
  .min(1, "Nama role wajib diisi.")
  .max(
    ROLE_NAME_MAX_LENGTH,
    `Nama role maksimal ${ROLE_NAME_MAX_LENGTH} huruf.`,
  );

const roleId = z.uuid("Role tidak ditemukan.");

export const createRoleSchema = z.object({ name: roleNameSchema });
export const renameRoleSchema = z.object({ roleId, name: roleNameSchema });
export const deleteRoleSchema = z.object({ roleId });

/** Isi baru permission beberapa role sekaligus (satu kali simpan di tabel centang). */
export const updateRolePermissionsSchema = z.object({
  roles: z
    .array(
      z.object({
        roleId,
        // Duplikat dibuang; urutan mengikuti PERMISSIONS agar perbandingan stabil.
        permissions: z
          .array(z.enum(PERMISSIONS))
          .transform((codes) => PERMISSIONS.filter((p) => codes.includes(p))),
      }),
    )
    .min(1),
});

export type CreateRoleInput = z.input<typeof createRoleSchema>;
export type RenameRoleInput = z.input<typeof renameRoleSchema>;
export type DeleteRoleInput = z.input<typeof deleteRoleSchema>;
export type UpdateRolePermissionsInput = z.input<
  typeof updateRolePermissionsSchema
>;

export type RoleDto = {
  id: string;
  name: string;
  permissions: Permission[];
  isSystem: boolean;
  memberCount: number;
  /** Owner bawaan: permission terkunci (selalu semua). */
  isOwner: boolean;
};

export type RoleListDto = {
  roles: RoleDto[];
  /** User boleh mengubah role (`member.manage`); UI hanya menampilkan bila false. */
  canManage: boolean;
};
