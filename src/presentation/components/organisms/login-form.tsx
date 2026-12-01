"use client";

import Link from "next/link";
import { useActionState, type ReactNode } from "react";
import { signInAction, type AuthFormState } from "../../actions/auth";
import { Button } from "../atoms/button";
import { FormField } from "../molecules/form-field";

/**
 * `hiddenFields` (misal input `next` dari URL) boleh dimuat belakangan di dalam Suspense
 * sendiri, sehingga form yang sedang diisi tidak pernah diganti dan isiannya tidak hilang.
 */
export function LoginForm({ hiddenFields }: { hiddenFields?: ReactNode }) {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    signInAction,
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
        autoComplete="current-password"
        required
        error={state.fieldErrors?.password}
      />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Sedang masuk…" : "Masuk"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Belum punya akun?{" "}
        <Link
          href="/register"
          className="font-medium text-foreground underline"
        >
          Daftar di sini
        </Link>
      </p>
    </form>
  );
}
