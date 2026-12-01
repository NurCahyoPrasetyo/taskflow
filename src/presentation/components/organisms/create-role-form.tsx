"use client";

import { useActionState } from "react";
import { createRoleAction, type RoleNameState } from "../../actions/role";
import { Button } from "../atoms/button";
import { FormAlert } from "../molecules/form-alert";
import { FormField } from "../molecules/form-field";

export function CreateRoleForm() {
  const [state, formAction, pending] = useActionState<RoleNameState, FormData>(
    createRoleAction,
    {},
  );

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      {state.error ? <FormAlert tone="error">{state.error}</FormAlert> : null}
      {state.success ? (
        <FormAlert tone="success">{state.success}</FormAlert>
      ) : null}
      <FormField
        // Dipasang ulang setelah berhasil agar isian kosong lagi.
        key={state.success}
        name="name"
        label="Nama role baru"
        required
        defaultValue={state.values?.name ?? ""}
        hint="Misal: Freelancer atau Klien. Role baru mulai tanpa akses."
        error={state.fieldErrors?.name}
      />
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Sedang menambahkan…" : "Tambah role"}
      </Button>
    </form>
  );
}
