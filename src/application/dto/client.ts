import { z } from "zod";
import {
  CLIENT_NAME_MAX_LENGTH,
  CLIENT_NOTES_MAX_LENGTH,
  CLIENT_PHONE_MAX_LENGTH,
  CLIENT_PIC_NAME_MAX_LENGTH,
  isClientColor,
  type ClientStatusFilter,
} from "@/domain/entities/client";
import type { ProjectStatus } from "@/domain/value-objects/project-status";
import {
  CLIENT_CODE_MAX_LENGTH,
  CLIENT_CODE_MIN_LENGTH,
  isClientCode,
  normalizeClientCode,
} from "@/domain/value-objects/client-code";

const CODE_FORMAT_MESSAGE = `Kode berisi ${CLIENT_CODE_MIN_LENGTH}–${CLIENT_CODE_MAX_LENGTH} huruf atau angka tanpa spasi, contoh: NUSA.`;

const nameSchema = z
  .string()
  .trim()
  .min(1, "Nama client wajib diisi.")
  .max(
    CLIENT_NAME_MAX_LENGTH,
    `Nama client maksimal ${CLIENT_NAME_MAX_LENGTH} huruf.`,
  );

/** Teks pilihan: kosong atau tidak diisi disimpan sebagai null. */
const optionalText = (max: number, message: string) =>
  z
    .string()
    .optional()
    .transform((value) => value?.trim() || null)
    .refine((value) => value === null || value.length <= max, message);

const clientDetailFields = {
  picName: optionalText(
    CLIENT_PIC_NAME_MAX_LENGTH,
    `Nama PIC maksimal ${CLIENT_PIC_NAME_MAX_LENGTH} huruf.`,
  ),
  email: optionalText(254, "Email terlalu panjang.").refine(
    (value) => value === null || z.email().safeParse(value).success,
    "Format email belum benar, contoh: nama@perusahaan.com.",
  ),
  phone: optionalText(
    CLIENT_PHONE_MAX_LENGTH,
    `Nomor telepon maksimal ${CLIENT_PHONE_MAX_LENGTH} karakter.`,
  ).refine(
    (value) => value === null || /^[0-9+()\-.\s]+$/.test(value),
    "Nomor telepon hanya berisi angka, spasi, +, -, atau tanda kurung.",
  ),
  color: z
    .string()
    .optional()
    .transform((value) => value?.trim().toLowerCase() || null)
    .refine(
      (value) => value === null || isClientColor(value),
      "Pilih warna dari daftar.",
    ),
  notes: optionalText(
    CLIENT_NOTES_MAX_LENGTH,
    `Catatan maksimal ${CLIENT_NOTES_MAX_LENGTH} huruf.`,
  ),
};

export const createClientSchema = z.object({
  name: nameSchema,
  /** Kosong = dibuat otomatis dari nama. */
  code: z
    .string()
    .optional()
    .transform((value) => normalizeClientCode(value ?? ""))
    .refine(
      (value) => value === "" || isClientCode(value),
      CODE_FORMAT_MESSAGE,
    ),
  ...clientDetailFields,
});

export type CreateClientInput = z.input<typeof createClientSchema>;

export const updateClientSchema = z.object({
  clientId: z.uuid("Client tidak ditemukan."),
  name: nameSchema,
  code: z
    .string()
    .transform(normalizeClientCode)
    .refine((value) => value !== "", "Kode singkat wajib diisi.")
    .refine(
      (value) => value === "" || isClientCode(value),
      CODE_FORMAT_MESSAGE,
    ),
  ...clientDetailFields,
});

export type UpdateClientInput = z.input<typeof updateClientSchema>;

export const clientIdSchema = z.object({
  clientId: z.uuid("Client tidak ditemukan."),
});

export type ClientIdInput = z.input<typeof clientIdSchema>;

export const setClientStatusSchema = clientIdSchema.extend({
  isActive: z.boolean(),
});

export type SetClientStatusInput = z.input<typeof setClientStatusSchema>;

// Filter datang dari URL: nilai kosong atau tidak dikenal diabaikan, bukan error.
export const listClientsSchema = z.object({
  search: z
    .string()
    .trim()
    .max(100)
    .optional()
    .catch(undefined)
    .transform((value) => value || undefined),
  status: z
    .enum(["active", "inactive", "all"])
    .optional()
    .catch(undefined)
    .transform((value): ClientStatusFilter | undefined =>
      value === "all" ? undefined : value,
    ),
});

/** Nilai mentah dari URL; yang tidak dikenal diabaikan. */
export type ListClientsInput = { search?: string; status?: string };

/** Hasil singkat setelah tambah client (onboarding dan halaman Client). */
export type ClientDto = { id: string; code: string; name: string };

export type ClientDetailDto = {
  id: string;
  code: string;
  name: string;
  picName: string | null;
  email: string | null;
  phone: string | null;
  color: string | null;
  notes: string | null;
  isActive: boolean;
};

export type ClientListItemDto = ClientDetailDto & {
  activeProjectCount: number;
};

export type ClientListDto = {
  clients: ClientListItemDto[];
  filter: { search?: string; status?: ClientStatusFilter };
  /** Boleh menambah, mengubah, menonaktifkan, dan menghapus (`client.manage`). */
  canManage: boolean;
};

export type ClientProjectDto = {
  id: string;
  name: string;
  slug: string;
  status: ProjectStatus;
};

export type ClientPageDto = {
  client: ClientDetailDto;
  /** Project milik client yang terlihat oleh user. */
  projects: ClientProjectDto[];
  /** False: user hanya melihat project tempat ia ditambahkan. */
  viewAllProjects: boolean;
  canManage: boolean;
};
