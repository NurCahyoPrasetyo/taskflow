import { z } from "zod";
import { isClientColor } from "@/domain/entities/client";

// Skema isian form yang dipakai lebih dari satu modul (client, project).

/** Teks pilihan: kosong atau tidak diisi disimpan sebagai null. */
export const optionalText = (max: number, message: string) =>
  z
    .string()
    .optional()
    .transform((value) => value?.trim() || null)
    .refine((value) => value === null || value.length <= max, message);

/** Warna `#rrggbb` dari pilihan warna; kosong = tanpa warna. */
export const optionalColor = z
  .string()
  .optional()
  .transform((value) => value?.trim().toLowerCase() || null)
  .refine(
    (value) => value === null || isClientColor(value),
    "Pilih warna dari daftar.",
  );
