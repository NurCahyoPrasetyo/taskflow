"use client";

import { useActionState, useState, useTransition } from "react";
import type { LabelListItemDto } from "@/application/dto/label";
import {
  deleteLabelAction,
  updateLabelAction,
  type LabelFormState,
} from "../../actions/label";
import { Button } from "../atoms/button";
import { ColorPicker } from "../molecules/color-picker";
import { ConfirmDialog } from "../molecules/confirm-dialog";
import { FormAlert } from "../molecules/form-alert";
import { FormField } from "../molecules/form-field";
import { LabelBadge } from "../molecules/label-badge";

/**
 * Satu label di Pengaturan → Label. Tanpa akses hanya ditampilkan; dengan akses bisa ganti
 * nama/warna dan dihapus permanen (dengan konfirmasi karena tidak bisa diurungkan).
 */
export function LabelItem({
  label,
  canManage,
}: {
  label: LabelListItemDto;
  canManage: boolean;
}) {
  const usage =
    label.taskCount > 0
      ? `Dipakai ${label.taskCount} tugas.`
      : "Belum dipakai tugas.";

  if (!canManage) {
    return (
      <li className="flex items-center justify-between gap-3 rounded-xl border p-4">
        <LabelBadge name={label.name} color={label.color} />
        <span className="text-sm text-muted-foreground">{usage}</span>
      </li>
    );
  }
  return <EditableLabelItem label={label} usage={usage} />;
}

function EditableLabelItem({
  label,
  usage,
}: {
  label: LabelListItemDto;
  usage: string;
}) {
  const [state, formAction, saving] = useActionState<LabelFormState, FormData>(
    updateLabelAction.bind(null, label.id),
    {},
  );
  const [deleteError, setDeleteError] = useState<string>();
  const [deleting, startDelete] = useTransition();
  const idPrefix = `label-${label.id}`;

  function remove() {
    startDelete(async () => {
      const result = await deleteLabelAction(label.id);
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
      <form action={formAction} noValidate className="flex flex-col gap-3">
        <FormField
          id={`${idPrefix}-name`}
          name="name"
          label={`Nama label "${label.name}"`}
          required
          defaultValue={state.values?.name ?? label.name}
          error={state.fieldErrors?.name}
          hint={usage}
        />
        <ColorPicker
          idPrefix={idPrefix}
          defaultValue={state.values?.color ?? label.color ?? ""}
          error={state.fieldErrors?.color}
        />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="outline" disabled={saving}>
            {saving ? "Sedang menyimpan…" : "Simpan label"}
          </Button>
          <ConfirmDialog
            trigger={
              <Button type="button" variant="destructive" disabled={deleting}>
                {deleting ? "Sedang menghapus…" : "Hapus"}
              </Button>
            }
            title={`Hapus label "${label.name}"?`}
            description="Label ini akan dilepas dari semua tugas dan tidak bisa dikembalikan."
            confirmLabel="Hapus label"
            destructive
            onConfirm={remove}
          />
        </div>
      </form>
    </li>
  );
}
