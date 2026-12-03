"use client";

import { Plus } from "lucide-react";
import { useActionState, useState } from "react";
import { toast } from "sonner";
import { DEFAULT_PRIORITY, PRIORITIES } from "@/domain/value-objects/priority";
import { createTaskAction, type TaskFormState } from "../../actions/task";
import { Button } from "../atoms/button";
import { Icon } from "../atoms/icon";
import { Label } from "../atoms/label";
import { NativeSelect } from "../atoms/native-select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../atoms/sheet";
import { FormAlert } from "../molecules/form-alert";
import { FormField } from "../molecules/form-field";
import { PRIORITY_STYLES } from "../molecules/priority-badge";

/**
 * Panel tambah tugas di satu project: cukup judul; prioritas dan tenggat boleh diisi.
 * Label, checklist, dan deskripsi diatur di panel detail setelah tugas dibuat.
 */
export function TaskFormSheet({ projectId }: { projectId: string }) {
  const [open, setOpen] = useState(false);
  // Form dipasang ulang setiap panel dibuka agar isian lama yang gagal tidak tertinggal.
  const [session, setSession] = useState(0);

  function onOpenChange(next: boolean) {
    if (next) setSession((value) => value + 1);
    setOpen(next);
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <Button>
          <Icon icon={Plus} />
          Tambah tugas
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Tambah tugas</SheetTitle>
          <SheetDescription>
            Cukup tulis judulnya. Prioritas dan tenggat boleh diisi nanti.
          </SheetDescription>
        </SheetHeader>
        <TaskForm
          key={session}
          projectId={projectId}
          onSaved={(message) => {
            setOpen(false);
            toast.success(message);
          }}
        />
      </SheetContent>
    </Sheet>
  );
}

function TaskForm({
  projectId,
  onSaved,
}: {
  projectId: string;
  onSaved: (message: string) => void;
}) {
  const [state, formAction, pending] = useActionState<TaskFormState, FormData>(
    async (previous, formData) => {
      const result = await createTaskAction(projectId, previous, formData);
      if (result.success) onSaved(result.success);
      return result;
    },
    {},
  );
  const errors = state.fieldErrors ?? {};

  // Id diawali `new-task-` agar tidak bentrok dengan form detail tugas.
  return (
    <form
      action={formAction}
      noValidate
      className="flex flex-col gap-4 px-4 pb-4"
    >
      {state.error ? <FormAlert tone="error">{state.error}</FormAlert> : null}
      <FormField
        id="new-task-title"
        name="title"
        label="Judul tugas"
        required
        autoFocus
        placeholder="Contoh: Perbaiki ukuran PDF"
        defaultValue={state.values?.title ?? ""}
        error={errors.title}
      />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="new-task-priority">Prioritas</Label>
        <NativeSelect
          id="new-task-priority"
          name="priority"
          defaultValue={state.values?.priority ?? String(DEFAULT_PRIORITY)}
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              P{p} · {PRIORITY_STYLES[p].label}
            </option>
          ))}
        </NativeSelect>
      </div>
      <FormField
        id="new-task-dueDate"
        name="dueDate"
        label="Tenggat (boleh dikosongkan)"
        type="date"
        defaultValue={state.values?.dueDate ?? ""}
        error={errors.dueDate}
      />
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Sedang menyimpan…" : "Tambah tugas"}
      </Button>
    </form>
  );
}
