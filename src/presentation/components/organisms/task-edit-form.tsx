"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import type { LabelDto } from "@/application/dto/label";
import type { AssigneeOptionDto, TaskDetailDto } from "@/application/dto/task";
import { PRIORITIES } from "@/domain/value-objects/priority";
import { LABELS_PATH } from "@/lib/routes";
import { saveTaskAction, type TaskFormState } from "../../actions/task";
import { Button } from "../atoms/button";
import { Label } from "../atoms/label";
import { NativeSelect } from "../atoms/native-select";
import { Textarea } from "../atoms/textarea";
import { ClientColorDot } from "../molecules/client-code-badge";
import { FormAlert } from "../molecules/form-alert";
import { FormField } from "../molecules/form-field";
import { MarkdownText } from "../molecules/markdown-text";
import { PRIORITY_STYLES } from "../molecules/priority-badge";

type TaskEditFormProps = {
  task: TaskDetailDto;
  labelOptions: LabelDto[];
  assigneeOptions: AssigneeOptionDto[];
};

/** Ubah judul, deskripsi (markdown + pratinjau), prioritas, tenggat, penanggung jawab, label. */
export function TaskEditForm({
  task,
  labelOptions,
  assigneeOptions,
}: TaskEditFormProps) {
  const [state, formAction, pending] = useActionState<TaskFormState, FormData>(
    saveTaskAction.bind(null, task.id),
    {},
  );
  const [description, setDescription] = useState(
    state.values?.description ?? task.description ?? "",
  );
  const errors = state.fieldErrors ?? {};
  const value = (
    field: "title" | "priority" | "dueDate" | "assigneeId",
    saved: string,
  ) => state.values?.[field] ?? saved;
  const selectedLabels = new Set(task.labels.map((l) => l.id));

  // Id diawali `task-` agar tidak bentrok dengan form lain yang tersimpan tersembunyi.
  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      {state.error ? <FormAlert tone="error">{state.error}</FormAlert> : null}
      {state.success ? (
        <FormAlert tone="success">{state.success}</FormAlert>
      ) : null}
      <FormField
        id="task-title"
        name="title"
        label="Judul"
        required
        defaultValue={value("title", task.title)}
        error={errors.title}
      />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="task-description">Deskripsi</Label>
        <Textarea
          id="task-description"
          name="description"
          rows={5}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby="task-description-hint"
        />
        <p
          id="task-description-hint"
          className={
            errors.description
              ? "text-sm text-destructive"
              : "text-sm text-muted-foreground"
          }
        >
          {errors.description ??
            "Bisa diberi format: **tebal**, - daftar, [teks](link)."}
        </p>
        {description.trim() ? (
          <details className="rounded-lg border px-3 py-2">
            <summary className="cursor-pointer text-sm font-medium">
              Pratinjau
            </summary>
            <MarkdownText source={description} className="pt-2" />
          </details>
        ) : null}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="task-priority">Prioritas</Label>
          <NativeSelect
            id="task-priority"
            name="priority"
            defaultValue={value("priority", String(task.priority))}
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                P{p} · {PRIORITY_STYLES[p].label}
              </option>
            ))}
          </NativeSelect>
        </div>
        <FormField
          id="task-dueDate"
          name="dueDate"
          label="Tenggat"
          type="date"
          defaultValue={value("dueDate", task.dueDate ?? "")}
          error={errors.dueDate}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="task-assigneeId">Penanggung jawab</Label>
        <NativeSelect
          id="task-assigneeId"
          name="assigneeId"
          defaultValue={value("assigneeId", task.assigneeId ?? "")}
          aria-invalid={errors.assigneeId ? true : undefined}
          aria-describedby={
            errors.assigneeId ? "task-assigneeId-error" : undefined
          }
        >
          <option value="">Belum ada</option>
          {assigneeOptions.map((option) => (
            <option key={option.userId} value={option.userId}>
              {option.name}
            </option>
          ))}
        </NativeSelect>
        {errors.assigneeId ? (
          <p id="task-assigneeId-error" className="text-sm text-destructive">
            {errors.assigneeId}
          </p>
        ) : null}
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Label</legend>
        {labelOptions.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {labelOptions.map((option) => (
              <label
                key={option.id}
                className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1 text-sm has-checked:border-ring has-checked:bg-muted"
              >
                <input
                  type="checkbox"
                  name="labelIds"
                  value={option.id}
                  defaultChecked={selectedLabels.has(option.id)}
                  className="size-4 accent-primary"
                />
                <ClientColorDot color={option.color} />
                {option.name}
              </label>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Belum ada label.{" "}
            <Link href={LABELS_PATH} className="underline underline-offset-4">
              Buat label di Pengaturan
            </Link>
          </p>
        )}
        {errors.labelIds ? (
          <p className="text-sm text-destructive">{errors.labelIds}</p>
        ) : null}
      </fieldset>
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Sedang menyimpan…" : "Simpan perubahan"}
      </Button>
    </form>
  );
}
