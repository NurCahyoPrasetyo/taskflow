"use client";

import { useActionState } from "react";
import {
  createWorkspaceAction,
  type WorkspaceStepState,
} from "../../actions/onboarding";
import { Button } from "../atoms/button";
import { FormField } from "../molecules/form-field";

export function OnboardingWorkspaceForm() {
  const [state, formAction, pending] = useActionState<
    WorkspaceStepState,
    FormData
  >(createWorkspaceAction, {});

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <FormField
        name="name"
        label="Nama workspace"
        autoComplete="organization"
        required
        autoFocus
        placeholder="Contoh: Studio Kreatif"
        hint="Biasanya nama tim atau usahamu. Bisa diubah nanti di Pengaturan."
        defaultValue={state.values?.name}
        error={state.fieldErrors?.name}
      />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Sedang menyimpan…" : "Lanjut"}
      </Button>
    </form>
  );
}
