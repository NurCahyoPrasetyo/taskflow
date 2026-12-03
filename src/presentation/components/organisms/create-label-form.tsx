"use client";

import { useActionState } from "react";
import { createLabelAction, type LabelFormState } from "../../actions/label";
import { Button } from "../atoms/button";
import { ColorPicker } from "../molecules/color-picker";
import { FormAlert } from "../molecules/form-alert";
import { FormField } from "../molecules/form-field";

export function CreateLabelForm() {
  const [state, formAction, pending] = useActionState<LabelFormState, FormData>(
    createLabelAction,
    {},
  );

  return (
    // Dipasang ulang setelah berhasil agar isian kosong lagi.
    <form
      key={state.success}
      action={formAction}
      noValidate
      className="flex flex-col gap-4"
    >
      {state.error ? <FormAlert tone="error">{state.error}</FormAlert> : null}
      {state.success ? (
        <FormAlert tone="success">{state.success}</FormAlert>
      ) : null}
      <FormField
        id="label-new-name"
        name="name"
        label="Nama label baru"
        required
        placeholder="Contoh: bug"
        defaultValue={state.values?.name ?? ""}
        error={state.fieldErrors?.name}
      />
      <ColorPicker
        idPrefix="label-new"
        defaultValue={state.values?.color ?? ""}
        error={state.fieldErrors?.color}
      />
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Sedang menambahkan…" : "Tambah label"}
      </Button>
    </form>
  );
}
