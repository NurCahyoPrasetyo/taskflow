"use client";

import { useActionState } from "react";
import type { RoleOptionDto } from "@/application/dto/member";
import {
  inviteMemberAction,
  type InviteMemberState,
} from "../../actions/member";
import { Button } from "../atoms/button";
import { Label } from "../atoms/label";
import { NativeSelect } from "../atoms/native-select";
import { CopyLinkField } from "../molecules/copy-link-field";
import { FormAlert } from "../molecules/form-alert";
import { FormField } from "../molecules/form-field";

// Server hanya tahu path-nya; alamat situs diambil dari browser yang sedang dibuka admin.
function absoluteUrl(path: string) {
  return typeof window === "undefined"
    ? path
    : new URL(path, window.location.origin).href;
}

/** Undang lewat email + role; hasilnya link yang disalin dan dikirim sendiri. */
export function InviteMemberForm({
  roleOptions,
}: {
  roleOptions: RoleOptionDto[];
}) {
  const [state, formAction, pending] = useActionState<
    InviteMemberState,
    FormData
  >(inviteMemberAction, {});
  const defaultRole =
    state.values?.roleId ??
    roleOptions.find((role) => role.name === "Member")?.id ??
    roleOptions[0]?.id;
  const roleError = state.fieldErrors?.roleId;

  return (
    <div className="flex flex-col gap-4">
      {state.error ? <FormAlert tone="error">{state.error}</FormAlert> : null}
      {state.success ? (
        <FormAlert tone="success">{state.success}</FormAlert>
      ) : null}
      {state.invitePath ? (
        <CopyLinkField
          id="link-undangan"
          label="Link undangan"
          value={absoluteUrl(state.invitePath)}
        />
      ) : null}
      <form action={formAction} noValidate className="flex flex-col gap-4">
        <FormField
          // Dipasang ulang setelah berhasil agar isian kosong lagi.
          key={state.invitePath}
          name="email"
          label="Email"
          type="email"
          autoComplete="off"
          required
          defaultValue={state.values?.email ?? ""}
          error={state.fieldErrors?.email}
        />
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="field-roleId">Role</Label>
          <NativeSelect
            id="field-roleId"
            name="roleId"
            defaultValue={defaultRole}
            aria-invalid={roleError ? true : undefined}
            aria-describedby={roleError ? "field-roleId-error" : undefined}
          >
            {roleOptions.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </NativeSelect>
          {roleError ? (
            <p id="field-roleId-error" className="text-sm text-destructive">
              {roleError}
            </p>
          ) : null}
        </div>
        <Button type="submit" disabled={pending} className="self-start">
          {pending ? "Sedang membuat link…" : "Buat link undangan"}
        </Button>
      </form>
    </div>
  );
}
