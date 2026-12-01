"use client";

import Link from "next/link";
import { useActionState } from "react";
import { APP_HOME_PATH } from "@/lib/routes";
import {
  createFirstClientAction,
  type ClientStepState,
} from "../../actions/onboarding";
import { Button } from "../atoms/button";
import { FormAlert } from "../molecules/form-alert";
import { FormField } from "../molecules/form-field";

export function OnboardingClientForm() {
  const [state, formAction, pending] = useActionState<
    ClientStepState,
    FormData
  >(createFirstClientAction, {});

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      {state.error ? <FormAlert tone="error">{state.error}</FormAlert> : null}
      <FormField
        name="name"
        label="Nama client"
        required
        autoFocus
        placeholder="Contoh: PT Nusantara Digital"
        hint="Pelanggan atau pihak yang memberi pekerjaan. Untuk pekerjaan sendiri, isi “Internal”."
        defaultValue={state.values?.name}
        error={state.fieldErrors?.name}
      />
      <FormField
        name="code"
        label="Kode singkat (boleh dikosongkan)"
        autoCapitalize="characters"
        placeholder="Contoh: NUSA"
        hint="Dipakai untuk mencatat tugas dengan cepat. Kosongkan agar dibuat otomatis dari nama."
        defaultValue={state.values?.code}
        error={state.fieldErrors?.code}
      />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Sedang menyimpan…" : "Lanjut"}
      </Button>
      <Button asChild variant="ghost">
        <Link href={APP_HOME_PATH}>Lewati, atur nanti</Link>
      </Button>
    </form>
  );
}
