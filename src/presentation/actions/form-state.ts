import type { z } from "zod";

// Helper bersama server action form. Bukan file "use server" agar boleh mengekspor fungsi biasa.

export type FormState<Field extends string> = {
  /** Pesan untuk seluruh form, misal tidak punya akses. */
  error?: string;
  /** Pesan berhasil yang ditampilkan di form (tanpa pindah halaman). */
  success?: string;
  fieldErrors?: Partial<Record<Field, string>>;
  /** Nilai yang diketik pengguna agar form tidak kosong lagi setelah gagal. */
  values?: Partial<Record<Field, string>>;
};

export function fieldErrorsOf<Field extends string>(
  error: z.ZodError,
): Partial<Record<Field, string>> {
  const result: Partial<Record<Field, string>> = {};
  for (const issue of error.issues) {
    const field = issue.path[0] as Field;
    result[field] ??= issue.message;
  }
  return result;
}

export function formText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}
