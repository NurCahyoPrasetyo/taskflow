"use client";

import { useActionState, useState, useTransition } from "react";
import type { RoleDto } from "@/application/dto/role";
import {
  deleteRoleAction,
  renameRoleAction,
  type RoleNameState,
} from "../../actions/role";
import { Button } from "../atoms/button";
import { Input } from "../atoms/input";
import { Label } from "../atoms/label";
import { ConfirmDialog } from "../molecules/confirm-dialog";
import { FormAlert } from "../molecules/form-alert";

type CustomRoleItemProps = {
  role: Pick<RoleDto, "id" | "name" | "memberCount">;
};

/** Satu role custom: ganti nama dan hapus (hanya bila tidak dipakai). */
export function CustomRoleItem({ role }: CustomRoleItemProps) {
  const [state, formAction, saving] = useActionState<RoleNameState, FormData>(
    renameRoleAction.bind(null, role.id),
    {},
  );
  const [deleteError, setDeleteError] = useState<string>();
  const [deleting, startDelete] = useTransition();
  const inputId = `role-name-${role.id}`;
  const errorId = `${inputId}-error`;
  const inUse = role.memberCount > 0;

  function remove() {
    startDelete(async () => {
      const result = await deleteRoleAction(role.id);
      setDeleteError(result.error);
    });
  }

  return (
    <li className="flex flex-col gap-3 rounded-xl border p-4">
      {state.error ? <FormAlert tone="error">{state.error}</FormAlert> : null}
      {deleteError ? <FormAlert tone="error">{deleteError}</FormAlert> : null}
      {state.success ? (
        <FormAlert tone="success">{state.success}</FormAlert>
      ) : null}
      <form
        action={formAction}
        noValidate
        className="flex flex-wrap items-end gap-2"
      >
        <div className="flex min-w-48 flex-1 flex-col gap-1.5">
          <Label htmlFor={inputId}>Nama role</Label>
          <Input
            id={inputId}
            name="name"
            required
            defaultValue={state.values?.name ?? role.name}
            aria-invalid={state.fieldErrors?.name ? true : undefined}
            aria-describedby={state.fieldErrors?.name ? errorId : undefined}
          />
        </div>
        <Button type="submit" variant="outline" disabled={saving}>
          {saving ? "Sedang menyimpan…" : "Simpan nama"}
        </Button>
        <ConfirmDialog
          trigger={
            <Button
              type="button"
              variant="destructive"
              disabled={inUse || deleting}
            >
              {deleting ? "Sedang menghapus…" : "Hapus"}
            </Button>
          }
          title={`Hapus role "${role.name}"?`}
          description="Role ini akan hilang dari workspace dan tidak bisa dikembalikan."
          confirmLabel="Hapus role"
          destructive
          onConfirm={remove}
        />
      </form>
      {state.fieldErrors?.name ? (
        <p id={errorId} className="text-sm text-destructive">
          {state.fieldErrors.name}
        </p>
      ) : null}
      <p className="text-sm text-muted-foreground">
        {inUse
          ? `Dipakai ${role.memberCount} anggota. Pindahkan mereka ke role lain sebelum menghapus.`
          : "Belum dipakai anggota."}
      </p>
    </li>
  );
}
