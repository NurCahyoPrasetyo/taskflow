"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import type {
  ClientOptionDto,
  ProjectDetailDto,
} from "@/application/dto/project";
import { PROJECTS_PATH } from "@/lib/routes";
import {
  deleteProjectAction,
  restoreProjectAction,
  setProjectStatusAction,
  type ProjectActionResult,
} from "../../actions/project";
import { useUndoToast } from "../../hooks/use-undo-toast";
import { Button } from "../atoms/button";
import { FormAlert } from "../molecules/form-alert";
import { ProjectFormSheet } from "./project-form-sheet";

/**
 * Tombol di halaman project: ubah, arsipkan/aktifkan lagi, dan hapus. Hapus bisa diurungkan
 * lewat toast, jadi tanpa dialog konfirmasi.
 */
export function ProjectActions({
  project,
  clientOptions,
}: {
  project: ProjectDetailDto;
  clientOptions: ClientOptionDto[];
}) {
  const router = useRouter();
  const showUndo = useUndoToast();
  const [result, setResult] = useState<ProjectActionResult>({});
  const [pending, startTransition] = useTransition();
  const archived = project.status === "archived";

  function toggleStatus() {
    startTransition(async () => {
      setResult(
        await setProjectStatusAction(
          project.id,
          archived ? "active" : "archived",
        ),
      );
    });
  }

  function remove() {
    startTransition(async () => {
      const deleted = await deleteProjectAction(project.id);
      if (!deleted.success) {
        setResult(deleted);
        return;
      }
      router.push(PROJECTS_PATH);
      showUndo(`Project "${project.name}" dihapus.`, async () => {
        const restored = await restoreProjectAction(project.id);
        if (restored.error) toast.error(restored.error);
        else toast.success(restored.success);
      });
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      {result.error ? <FormAlert tone="error">{result.error}</FormAlert> : null}
      {result.success ? (
        <FormAlert tone="success">{result.success}</FormAlert>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <ProjectFormSheet
          project={project}
          clientOptions={clientOptions}
          trigger={<Button variant="outline">Ubah</Button>}
        />
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={toggleStatus}
        >
          {archived ? "Aktifkan lagi" : "Arsipkan"}
        </Button>
        <Button
          type="button"
          variant="destructive"
          disabled={pending}
          onClick={remove}
        >
          Hapus
        </Button>
      </div>
    </div>
  );
}
