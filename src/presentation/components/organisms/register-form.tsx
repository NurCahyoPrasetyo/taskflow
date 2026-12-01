"use client";

import Link from "next/link";
import { useActionState, type ReactNode } from "react";
import { MIN_PASSWORD_LENGTH } from "@/application/dto/auth";
import { signUpAction, type AuthFormState } from "../../actions/auth";
import { Button } from "../atoms/button";
import { FormField } from "../molecules/form-field";

/** `hiddenFields` (misal `next` dari link undangan) dimuat dalam Suspense sendiri. */
export function RegisterForm({ hiddenFields }: { hiddenFields?: ReactNode }) {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    signUpAction,
    {},
  );

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      {hiddenFields}
      {state.error ? (
        <p
          role="alert"
          className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {state.error}
        </p>
      ) : null}
      <FormField
        name="name"
        label="Nama"
        autoComplete="name"
        required
        defaultValue={state.values?.name}
        error={state.fieldErrors?.name}
      />
      <FormField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
      />
      <FormField
        name="password"
        label="Kata sandi"
        type="password"
        autoComplete="new-password"
        required
        hint={`Minimal ${MIN_PASSWORD_LENGTH} karakter.`}
        error={state.fieldErrors?.password}
      />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Sedang mendaftar…" : "Daftar"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Sudah punya akun?{" "}
        <Link href="/login" className="font-medium text-foreground underline">
          Masuk di sini
        </Link>
      </p>
    </form>
  );
}
