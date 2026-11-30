"use server";

import { redirect } from "next/navigation";
import type { z } from "zod";
import { signInSchema, signUpSchema } from "@/application/dto/auth";
import { AuthenticationError } from "@/domain/errors/domain-error";
import { getAuthService } from "@/lib/container";
import { APP_HOME_PATH, LOGIN_PATH, safeRedirectPath } from "@/lib/routes";
import { authFailureMessage } from "../errors/auth-message";

export type AuthFormState = {
  /** Pesan untuk seluruh form, misal email/kata sandi tidak cocok. */
  error?: string;
  fieldErrors?: Partial<Record<"name" | "email" | "password", string>>;
  /** Nilai yang diketik pengguna (tanpa kata sandi) agar form tidak kosong lagi. */
  values?: { name?: string; email?: string };
};

function fieldErrorsOf(error: z.ZodError): AuthFormState["fieldErrors"] {
  const result: AuthFormState["fieldErrors"] = {};
  for (const issue of error.issues) {
    const field = issue.path[0] as keyof NonNullable<
      AuthFormState["fieldErrors"]
    >;
    result[field] ??= issue.message;
  }
  return result;
}

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

async function attempt(
  work: () => Promise<void>,
  values: AuthFormState["values"],
): Promise<AuthFormState | null> {
  try {
    await work();
    return null;
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return { error: authFailureMessage(error.reason), values };
    }
    throw error;
  }
}

export async function signInAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const values = { email: text(formData, "email") };
  const parsed = signInSchema.safeParse({
    email: values.email,
    password: text(formData, "password"),
  });
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  const auth = await getAuthService();
  const failed = await attempt(() => auth.signIn(parsed.data), values);
  if (failed) return failed;

  redirect(safeRedirectPath(formData.get("next")));
}

export async function signUpAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const values = {
    name: text(formData, "name"),
    email: text(formData, "email"),
  };
  const parsed = signUpSchema.safeParse({
    ...values,
    password: text(formData, "password"),
  });
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  const auth = await getAuthService();
  const failed = await attempt(() => auth.signUp(parsed.data), values);
  if (failed) return failed;

  redirect(APP_HOME_PATH);
}

export async function signOutAction(): Promise<void> {
  await (await getAuthService()).signOut();
  redirect(LOGIN_PATH);
}
