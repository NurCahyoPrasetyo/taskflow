"use client";

import Link from "next/link";
import { useActionState } from "react";
import { APP_HOME_PATH } from "@/lib/routes";
import {
  createFirstProjectAction,
  type ProjectStepState,
} from "../../actions/onboarding";
import { Button } from "../atoms/button";
import { FormAlert } from "../molecules/form-alert";
import { FormField } from "../molecules/form-field";

export function OnboardingProjectForm({ clientId }: { clientId: string }) {
  const [state, formAction, pending] = useActionState<
    ProjectStepState,
    FormData
  >(createFirstProjectAction, {});

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="clientId" value={clientId} />
      {state.error ? <FormAlert tone="error">{state.error}</FormAlert> : null}
      <FormField
        name="projectName"
        label="Nama project"
        required
        autoFocus
        placeholder="Contoh: Website Company Profile"
        defaultValue={state.values?.projectName}
        error={state.fieldErrors?.projectName}
      />
      <FormField
        name="taskTitle"
        label="Tugas pertama (boleh dikosongkan)"
        placeholder="Contoh: Kumpulkan materi dari client"
        hint="Satu hal yang ingin kamu kerjakan di project ini."
        defaultValue={state.values?.taskTitle}
        error={state.fieldErrors?.taskTitle}
      />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Sedang menyimpan…" : "Selesai"}
      </Button>
      <Button asChild variant="ghost">
        <Link href={APP_HOME_PATH}>Lewati, atur nanti</Link>
      </Button>
    </form>
  );
}
