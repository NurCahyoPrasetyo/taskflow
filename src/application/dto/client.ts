import { z } from "zod";
import { CLIENT_NAME_MAX_LENGTH } from "@/domain/entities/client";
import {
  CLIENT_CODE_MAX_LENGTH,
  CLIENT_CODE_MIN_LENGTH,
  isClientCode,
  normalizeClientCode,
} from "@/domain/value-objects/client-code";

export const createClientSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama client wajib diisi.")
    .max(
      CLIENT_NAME_MAX_LENGTH,
      `Nama client maksimal ${CLIENT_NAME_MAX_LENGTH} huruf.`,
    ),
  /** Kosong = dibuat otomatis dari nama. */
  code: z
    .string()
    .optional()
    .transform((value) => normalizeClientCode(value ?? ""))
    .refine(
      (value) => value === "" || isClientCode(value),
      `Kode berisi ${CLIENT_CODE_MIN_LENGTH}–${CLIENT_CODE_MAX_LENGTH} huruf atau angka tanpa spasi, contoh: NUSA.`,
    ),
});

export type CreateClientInput = z.input<typeof createClientSchema>;

export type ClientDto = { id: string; code: string; name: string };
