"use client";

import { useActionState } from "react";
import {
  renameWorkspaceAction,
  type WorkspaceNameState,
} from "../../actions/workspace";
import { Button } from "../atoms/button";
import { FormAlert } from "../molecules/form-alert";
import { FormField } from "../molecules/form-field";

type WorkspaceNameFormProps = {
  name: string;
  /** Tanpa akses, nama hanya ditampilkan. Tetap dicek ulang di server. */
  canManage: boolean;
};

export function WorkspaceNameForm({ name, canManage }: WorkspaceNameFormProps) {
  const [state, formAction, pending] = useActionState<
    WorkspaceNameState,
    FormData
  >(renameWorkspaceAction, {});

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      {state.error ? <FormAlert tone="error">{state.error}</FormAlert> : null}
      {state.success ? (
        <FormAlert tone="success">{state.success}</FormAlert>
      ) : null}
      <FormField
        name="name"
        label="Nama workspace"
        required
        readOnly={!canManage}
        defaultValue={state.values?.name ?? name}
        hint={
          canManage
            ? "Tampil di menu samping untuk semua anggota."
            : "Kamu belum punya akses untuk mengubah nama workspace."
        }
        error={state.fieldErrors?.name}
      />
      {canManage ? (
        <Button type="submit" disabled={pending} className="self-start">
          {pending ? "Sedang menyimpan…" : "Simpan"}
        </Button>
      ) : null}
    </form>
  );
}
