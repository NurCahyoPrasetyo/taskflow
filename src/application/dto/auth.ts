import { z } from "zod";

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;

const email = z
  .string()
  .trim()
  .min(1, "Email wajib diisi.")
  .pipe(z.email("Format email belum benar, contoh: nama@email.com."))
  .transform((value) => value.toLowerCase());

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export const signUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama wajib diisi.")
    .max(100, "Nama terlalu panjang, maksimal 100 huruf."),
  email,
  password: z
    .string()
    .min(
      MIN_PASSWORD_LENGTH,
      `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`,
    )
    .max(
      MAX_PASSWORD_LENGTH,
      `Kata sandi maksimal ${MAX_PASSWORD_LENGTH} karakter.`,
    ),
});

export type SignInData = z.infer<typeof signInSchema>;
export type SignUpData = z.infer<typeof signUpSchema>;
