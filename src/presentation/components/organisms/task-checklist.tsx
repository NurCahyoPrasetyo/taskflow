"use client";

import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useOptimistic, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import type { ChecklistItemDto } from "@/application/dto/task";
import {
  addChecklistItemAction,
  deleteChecklistItemAction,
  moveChecklistItemAction,
  toggleChecklistItemAction,
  type TaskActionResult,
} from "../../actions/task";
import { Button } from "../atoms/button";
import { Icon } from "../atoms/icon";
import { Input } from "../atoms/input";
import { Label } from "../atoms/label";

type TaskChecklistProps = {
  taskId: string;
  items: ChecklistItemDto[];
  canUpdate: boolean;
};

/** Checklist tugas: tambah, centang, naik/turunkan urutan, dan hapus poin. */
export function TaskChecklist({
  taskId,
  items: savedItems,
  canUpdate,
}: TaskChecklistProps) {
  const [draft, setDraft] = useState("");
  const [pending, startTransition] = useTransition();
  // Centang langsung terlihat; kembali seperti semula bila gagal disimpan.
  const [items, setChecked] = useOptimistic(
    savedItems,
    (state, { id, isDone }: { id: string; isDone: boolean }) =>
      state.map((item) => (item.id === id ? { ...item, isDone } : item)),
  );
  const done = items.filter((item) => item.isDone).length;

  function run(work: () => Promise<TaskActionResult>, onSuccess?: () => void) {
    startTransition(async () => {
      const result = await work();
      if (result.error) toast.error(result.error);
      else onSuccess?.();
    });
  }

  function toggle(itemId: string, isDone: boolean) {
    startTransition(async () => {
      setChecked({ id: itemId, isDone });
      const result = await toggleChecklistItemAction(taskId, itemId, isDone);
      if (result.error) toast.error(result.error);
    });
  }

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = draft.trim();
    if (!title) return;
    run(
      () => addChecklistItemAction(taskId, title),
      () => setDraft(""),
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {items.length === 0
          ? "Belum ada poin checklist."
          : `${done} dari ${items.length} poin selesai.`}
      </p>
      {items.length > 0 ? (
        <ul
          aria-label="Checklist"
          className="flex flex-col divide-y rounded-lg border"
        >
          {items.map((item, index) => {
            const inputId = `checklist-${item.id}`;
            return (
              <li key={item.id} className="flex items-center gap-2 px-3 py-2">
                <input
                  id={inputId}
                  type="checkbox"
                  checked={item.isDone}
                  disabled={!canUpdate || pending}
                  onChange={(event) => toggle(item.id, event.target.checked)}
                  className="size-4 shrink-0 accent-primary"
                />
                <label
                  htmlFor={inputId}
                  className={
                    item.isDone
                      ? "min-w-0 flex-1 break-words text-muted-foreground line-through"
                      : "min-w-0 flex-1 break-words"
                  }
                >
                  {item.title}
                </label>
                {canUpdate ? (
                  <div className="flex shrink-0 gap-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Naikkan "${item.title}"`}
                      disabled={pending || index === 0}
                      onClick={() =>
                        run(() =>
                          moveChecklistItemAction(taskId, item.id, "up"),
                        )
                      }
                    >
                      <Icon icon={ArrowUp} />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Turunkan "${item.title}"`}
                      disabled={pending || index === items.length - 1}
                      onClick={() =>
                        run(() =>
                          moveChecklistItemAction(taskId, item.id, "down"),
                        )
                      }
                    >
                      <Icon icon={ArrowDown} />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Hapus "${item.title}"`}
                      disabled={pending}
                      onClick={() =>
                        run(() => deleteChecklistItemAction(taskId, item.id))
                      }
                    >
                      <Icon icon={Trash2} />
                    </Button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
      {canUpdate ? (
        <form onSubmit={add} className="flex items-end gap-2">
          <div className="flex flex-1 flex-col gap-1.5">
            <Label htmlFor="checklist-new">Poin baru</Label>
            <Input
              id="checklist-new"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Contoh: Tulis test"
              autoComplete="off"
            />
          </div>
          <Button type="submit" variant="outline" disabled={pending}>
            Tambah poin
          </Button>
        </form>
      ) : null}
    </div>
  );
}
