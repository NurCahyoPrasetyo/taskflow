"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  TASK_STATUSES,
  type TaskStatus,
} from "@/domain/value-objects/task-status";
import {
  changeTaskStatusAction,
  undoTaskStatusAction,
} from "../../actions/task";
import { useUndoToast } from "../../hooks/use-undo-toast";
import { Label } from "../atoms/label";
import { NativeSelect } from "../atoms/native-select";
import { STATUS_STYLES } from "../molecules/status-pill";

type TaskStatusControlProps = {
  taskId: string;
  title: string;
  status: TaskStatus;
  /** Status yang boleh dipilih dari status sekarang (aturan transisi di domain). */
  nextStatuses: TaskStatus[];
};

/**
 * Pilihan status tugas. Pindah status langsung disimpan lalu muncul toast Urungkan; status
 * yang tidak bisa dicapai dari status sekarang dinonaktifkan. Pasang ulang dengan `key` =
 * status agar pilihan mengikuti data terbaru.
 */
export function TaskStatusControl({
  taskId,
  title,
  status,
  nextStatuses,
}: TaskStatusControlProps) {
  const showUndo = useUndoToast();
  const [selected, setSelected] = useState(status);
  const [pending, startTransition] = useTransition();

  function change(next: TaskStatus) {
    setSelected(next);
    startTransition(async () => {
      const result = await changeTaskStatusAction(taskId, next);
      if (result.error) {
        setSelected(status);
        toast.error(result.error);
        return;
      }
      if (!result.changed) return;
      showUndo(
        `"${title}" dipindah ke ${STATUS_STYLES[next].label}.`,
        async () => {
          const undone = await undoTaskStatusAction(taskId);
          if (undone.error) toast.error(undone.error);
          else toast.success(undone.success);
        },
      );
    });
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="task-status">Status</Label>
      <NativeSelect
        id="task-status"
        value={selected}
        disabled={pending}
        onChange={(event) => change(event.target.value as TaskStatus)}
        className="sm:w-56"
      >
        {TASK_STATUSES.map((value) => (
          <option
            key={value}
            value={value}
            disabled={value !== status && !nextStatuses.includes(value)}
          >
            {STATUS_STYLES[value].label}
          </option>
        ))}
      </NativeSelect>
      {status === "done" || status === "dropped" ? (
        <p className="text-xs text-muted-foreground">
          Untuk menandai Tertahan atau Dibatalkan, buka lagi tugas ini dulu
          (Belum mulai atau Dikerjakan).
        </p>
      ) : null}
    </div>
  );
}
