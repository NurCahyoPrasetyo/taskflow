"use client";

import { Users } from "lucide-react";
import { useState, useTransition } from "react";
import type {
  ProjectMemberDto,
  ProjectMemberOptionDto,
} from "@/application/dto/project";
import {
  addProjectMemberAction,
  removeProjectMemberAction,
  type ProjectActionResult,
} from "../../actions/project";
import { Button } from "../atoms/button";
import { Label } from "../atoms/label";
import { NativeSelect } from "../atoms/native-select";
import { EmptyState } from "../molecules/empty-state";
import { FormAlert } from "../molecules/form-alert";

type ProjectMembersProps = {
  projectId: string;
  members: ProjectMemberDto[];
  /** Anggota workspace aktif yang belum ada di project. */
  options: ProjectMemberOptionDto[];
  /** Boleh menambah/mengeluarkan (`project.manage`). */
  canManage: boolean;
};

/**
 * Tab Anggota di halaman project. Anggota project tetap bisa membuka project ini walaupun
 * role-nya tidak boleh melihat semua project.
 */
export function ProjectMembers({
  projectId,
  members,
  options,
  canManage,
}: ProjectMembersProps) {
  const [result, setResult] = useState<ProjectActionResult>({});
  const [pending, startTransition] = useTransition();
  const [memberId, setMemberId] = useState("");

  function run(work: () => Promise<ProjectActionResult>) {
    startTransition(async () => {
      const outcome = await work();
      setResult(outcome);
      if (outcome.success) setMemberId("");
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Anggota project tetap bisa membuka project ini walaupun role-nya tidak
        boleh melihat semua project.
      </p>
      {result.error ? <FormAlert tone="error">{result.error}</FormAlert> : null}
      {result.success ? (
        <FormAlert tone="success">{result.success}</FormAlert>
      ) : null}
      {canManage ? (
        options.length > 0 ? (
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              run(() => addProjectMemberAction(projectId, memberId));
            }}
          >
            <div className="flex min-w-56 flex-col gap-1.5">
              <Label htmlFor="project-member-add">Tambah anggota</Label>
              <NativeSelect
                id="project-member-add"
                value={memberId}
                onChange={(event) => setMemberId(event.target.value)}
              >
                <option value="">Pilih anggota…</option>
                {options.map((option) => (
                  <option key={option.memberId} value={option.memberId}>
                    {option.name} ({option.email})
                  </option>
                ))}
              </NativeSelect>
            </div>
            <Button type="submit" disabled={pending || !memberId}>
              Tambahkan
            </Button>
          </form>
        ) : (
          <p className="text-sm text-muted-foreground">
            Semua anggota workspace sudah ada di project ini.
          </p>
        )
      ) : null}
      {members.length > 0 ? (
        <ul aria-label="Anggota project" className="flex flex-col gap-2">
          {members.map((member) => (
            <li
              key={member.userId}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate font-medium">{member.name}</span>
                <span className="truncate text-sm text-muted-foreground">
                  {member.email}
                </span>
              </div>
              {canManage ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={pending}
                  aria-label={`Keluarkan ${member.name}`}
                  onClick={() =>
                    run(() =>
                      removeProjectMemberAction(projectId, member.userId),
                    )
                  }
                >
                  Keluarkan
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={Users}
          title="Belum ada anggota project"
          description="Tambahkan anggota agar mereka bisa membuka project ini."
        />
      )}
    </div>
  );
}
