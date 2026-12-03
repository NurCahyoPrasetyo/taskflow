import { ListChecks, UserRound } from "lucide-react";
import Link from "next/link";
import type { TaskListItemDto } from "@/application/dto/task";
import { Icon } from "../atoms/icon";
import { DueDateText } from "../molecules/due-date-text";
import { LabelBadge } from "../molecules/label-badge";
import { PriorityBadge } from "../molecules/priority-badge";
import { StatusPill } from "../molecules/status-pill";
import { TaskIndicators } from "../molecules/task-indicators";

type TaskListProps = {
  tasks: TaskListItemDto[];
  /** Nama daftar untuk pembaca layar. */
  label?: string;
};

/**
 * Daftar tugas: judul (membuka panel detail lewat `?task=<id>` di halaman yang sama), status,
 * prioritas, tenggat, penanda terlambat/tertunda, label, checklist, dan penanggung jawab.
 */
export function TaskList({ tasks, label = "Daftar tugas" }: TaskListProps) {
  return (
    <ul aria-label={label} className="flex flex-col divide-y rounded-xl border">
      {tasks.map((task) => {
        const closed = task.status === "done" || task.status === "dropped";
        return (
          <li key={task.id} className="flex flex-col gap-2 px-3 py-3 md:px-4">
            <Link
              href={{ query: { task: task.id } }}
              scroll={false}
              className={
                closed
                  ? "self-start font-medium text-muted-foreground underline-offset-4 hover:underline"
                  : "self-start font-medium underline-offset-4 hover:underline"
              }
            >
              {task.title}
            </Link>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              <StatusPill status={task.status} />
              <PriorityBadge priority={task.priority} />
              <TaskIndicators indicators={task.indicators} />
              {task.dueDate ? (
                <span>
                  Tenggat <DueDateText date={task.dueDate} />
                </span>
              ) : null}
              {task.labels.map((l) => (
                <LabelBadge key={l.id} name={l.name} color={l.color} />
              ))}
              {task.checklistTotal > 0 ? (
                <span className="inline-flex items-center gap-1">
                  <Icon icon={ListChecks} className="size-3.5" />
                  {task.checklistDone}/{task.checklistTotal}
                  <span className="sr-only">poin checklist selesai</span>
                </span>
              ) : null}
              {task.assigneeName ? (
                <span className="inline-flex items-center gap-1">
                  <Icon icon={UserRound} className="size-3.5" />
                  {task.assigneeName}
                </span>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
