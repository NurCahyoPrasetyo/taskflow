"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import type { ActivityItemDto } from "@/application/dto/activity";
import type { TaskPageDto } from "@/application/dto/task";
import { projectPath } from "@/lib/routes";
import { deleteTaskAction, restoreTaskAction } from "../../actions/task";
import { useUndoToast } from "../../hooks/use-undo-toast";
import { Button } from "../atoms/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "../atoms/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../atoms/tabs";
import { DueDateText } from "../molecules/due-date-text";
import { LabelBadge } from "../molecules/label-badge";
import { MarkdownText } from "../molecules/markdown-text";
import { PriorityBadge } from "../molecules/priority-badge";
import { StatusPill } from "../molecules/status-pill";
import { TaskIndicators } from "../molecules/task-indicators";
import { HistoryTab } from "./history-tab";
import { TaskChecklist } from "./task-checklist";
import { TaskEditForm } from "./task-edit-form";
import { TaskStatusControl } from "./task-status-control";

type TaskDetailSheetProps = TaskPageDto & {
  /** Riwayat tugas (`GetEntityHistory`). */
  history: ActivityItemDto[];
  /** Alamat halaman tanpa `?task=`; dibuka saat panel ditutup. */
  closeHref: string;
};

/**
 * Panel samping detail tugas, terbuka selama alamat halaman berisi `?task=<id>`. Berisi
 * status (dengan Urungkan), isian, label, checklist, riwayat, dan tombol hapus.
 */
export function TaskDetailSheet({
  task,
  labelOptions,
  assigneeOptions,
  canUpdate,
  canDelete,
  history,
  closeHref,
}: TaskDetailSheetProps) {
  const router = useRouter();
  const showUndo = useUndoToast();
  const [deleting, startDelete] = useTransition();
  const done = task.checklist.filter((item) => item.isDone).length;

  function close() {
    router.replace(closeHref, { scroll: false });
  }

  function remove() {
    startDelete(async () => {
      const deleted = await deleteTaskAction(task.id);
      if (deleted.error) {
        toast.error(deleted.error);
        return;
      }
      close();
      showUndo(`Tugas "${task.title}" dihapus.`, async () => {
        const restored = await restoreTaskAction(task.id);
        if (restored.error) toast.error(restored.error);
        else toast.success(restored.success);
      });
    });
  }

  // Tidak modal: toast Urungkan dan daftar tugas di belakang panel tetap bisa diklik (panel
  // modal mengunci pointer, fokus, dan pembaca layar di luar panel). Klik di luar tidak
  // menutup panel; tutup lewat tombol Tutup, Escape, atau membuka tugas lain.
  return (
    <Sheet open modal={false} onOpenChange={(open) => (open ? null : close())}>
      <SheetContent
        className="w-full overflow-y-auto border-l shadow-2xl sm:max-w-xl"
        onInteractOutside={(event) => event.preventDefault()}
      >
        <SheetHeader>
          <SheetTitle className="pr-8 text-lg">{task.title}</SheetTitle>
          <SheetDescription>
            Tugas di project{" "}
            <Link
              href={projectPath(task.projectSlug)}
              className="underline underline-offset-4"
            >
              {task.projectName}
            </Link>
          </SheetDescription>
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <StatusPill status={task.status} />
            <PriorityBadge priority={task.priority} />
            <TaskIndicators indicators={task.indicators} />
            {task.dueDate ? (
              <span className="text-xs text-muted-foreground">
                Tenggat <DueDateText date={task.dueDate} />
              </span>
            ) : null}
          </div>
        </SheetHeader>
        <div className="flex flex-col gap-4 px-4">
          {canUpdate ? (
            <TaskStatusControl
              key={task.status}
              taskId={task.id}
              title={task.title}
              status={task.status}
              nextStatuses={task.nextStatuses}
            />
          ) : null}
          <Tabs defaultValue="detail">
            <TabsList>
              <TabsTrigger value="detail">Detail</TabsTrigger>
              <TabsTrigger value="checklist">
                Checklist
                {task.checklist.length > 0
                  ? ` (${done}/${task.checklist.length})`
                  : null}
              </TabsTrigger>
              <TabsTrigger value="riwayat">Riwayat</TabsTrigger>
            </TabsList>
            <TabsContent value="detail" className="pt-2">
              {canUpdate ? (
                <TaskEditForm
                  key={task.id}
                  task={task}
                  labelOptions={labelOptions}
                  assigneeOptions={assigneeOptions}
                />
              ) : (
                <TaskReadOnly task={task} />
              )}
            </TabsContent>
            <TabsContent value="checklist" className="pt-2">
              <TaskChecklist
                taskId={task.id}
                items={task.checklist}
                canUpdate={canUpdate}
              />
            </TabsContent>
            <TabsContent value="riwayat" className="pt-2">
              <HistoryTab entries={history} idPrefix="riwayat-task" />
            </TabsContent>
          </Tabs>
        </div>
        {canDelete ? (
          <SheetFooter>
            <Button
              type="button"
              variant="destructive"
              disabled={deleting}
              onClick={remove}
              className="self-start"
            >
              {deleting ? "Sedang menghapus…" : "Hapus tugas"}
            </Button>
          </SheetFooter>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

/** Tampilan tanpa form untuk anggota tanpa akses ubah tugas. */
function TaskReadOnly({ task }: { task: TaskPageDto["task"] }) {
  return (
    <div className="flex flex-col gap-3 text-sm">
      {task.description ? (
        <MarkdownText source={task.description} />
      ) : (
        <p className="text-muted-foreground">Belum ada deskripsi.</p>
      )}
      <p>
        <span className="text-muted-foreground">Penanggung jawab: </span>
        {task.assigneeName ?? "Belum ada"}
      </p>
      {task.labels.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {task.labels.map((l) => (
            <LabelBadge key={l.id} name={l.name} color={l.color} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
