import type { Metadata } from "next";
import { Columns3, ExternalLink, ListTodo } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { ProjectPageDto } from "@/application/dto/project";
import type { TaskPageDto } from "@/application/dto/task";
import { NotFoundError } from "@/domain/errors/domain-error";
import {
  getEntityHistory,
  getProject,
  getTask,
  listProjectTasks,
} from "@/lib/container";
import { getRequestContext } from "@/lib/request-context";
import { clientPath, projectPath, PROJECTS_PATH } from "@/lib/routes";
import { Badge } from "@/presentation/components/atoms/badge";
import { Icon } from "@/presentation/components/atoms/icon";
import { Spinner } from "@/presentation/components/atoms/spinner";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/presentation/components/atoms/tabs";
import {
  ClientCodeBadge,
  ClientColorDot,
} from "@/presentation/components/molecules/client-code-badge";
import { EmptyState } from "@/presentation/components/molecules/empty-state";
import { ProjectStatusBadge } from "@/presentation/components/molecules/project-status-badge";
import { HistoryTab } from "@/presentation/components/organisms/history-tab";
import { ProjectActions } from "@/presentation/components/organisms/project-actions";
import { ProjectMembers } from "@/presentation/components/organisms/project-members";
import { TaskDetailSheet } from "@/presentation/components/organisms/task-detail-sheet";
import { TaskFormSheet } from "@/presentation/components/organisms/task-form-sheet";
import { TaskList } from "@/presentation/components/organisms/task-list";

export const metadata: Metadata = { title: "Project · TaskFlow" };

function ProjectLink({ label, href }: { label: string; href: string | null }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 text-sm underline-offset-4 hover:underline"
    >
      {label}
      <Icon icon={ExternalLink} className="size-3.5" />
      <span className="sr-only">(buka di tab baru)</span>
    </a>
  );
}

async function ProjectHistory({ projectId }: { projectId: string }) {
  const ctx = await getRequestContext();
  const entries = await getEntityHistory().execute(ctx, {
    entityType: "project",
    entityId: projectId,
  });
  return <HistoryTab entries={entries} idPrefix="riwayat-project" />;
}

async function ProjectTasks({ projectId }: { projectId: string }) {
  const ctx = await getRequestContext();
  const tasks = await listProjectTasks().execute(ctx, { projectId });
  const addButton = ctx.can("task.create") ? (
    <TaskFormSheet projectId={projectId} />
  ) : null;

  if (tasks.length === 0) {
    return (
      <EmptyState
        icon={ListTodo}
        title="Belum ada tugas"
        description="Catat pekerjaan untuk project ini supaya progresnya terlihat."
        action={addButton}
      />
    );
  }
  return (
    <div className="flex flex-col gap-4">
      {addButton ? <div className="self-end">{addButton}</div> : null}
      <TaskList tasks={tasks} />
    </div>
  );
}

/** Panel detail tugas, terbuka bila alamat berisi `?task=<id>`. */
async function TaskPanel({
  params,
  searchParams,
}: PageProps<"/projects/[slug]">) {
  const [{ slug }, { task: taskId }] = await Promise.all([
    params,
    searchParams,
  ]);
  if (typeof taskId !== "string") return null;
  const ctx = await getRequestContext();
  let page: TaskPageDto;
  try {
    page = await getTask().execute(ctx, { taskId });
  } catch (error) {
    // Tugas yang sudah dihapus atau tidak terlihat: panel tidak dibuka.
    if (error instanceof NotFoundError) return null;
    throw error;
  }
  const history = await getEntityHistory().execute(ctx, {
    entityType: "task",
    entityId: page.task.id,
  });
  return (
    <TaskDetailSheet
      key={page.task.id}
      {...page}
      history={history}
      closeHref={projectPath(slug)}
    />
  );
}

async function ProjectDetail({
  params,
}: Pick<PageProps<"/projects/[slug]">, "params">) {
  const [ctx, { slug }] = await Promise.all([getRequestContext(), params]);
  let page: ProjectPageDto;
  try {
    page = await getProject().execute(ctx, { slug });
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
  const { project, client, members, memberOptions, clientOptions, canManage } =
    page;
  const hasLinks = Boolean(
    project.repoUrl || project.stageUrl || project.prodUrl,
  );

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
      <Link
        href={PROJECTS_PATH}
        className="self-start text-sm text-muted-foreground underline-offset-4 hover:underline"
      >
        ← Semua project
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <ClientColorDot color={project.color} className="size-3" />
            <h1 className="text-2xl font-semibold tracking-tight">
              {project.name}
            </h1>
            <ProjectStatusBadge status={project.status} />
          </div>
          <Link
            href={clientPath(client.id)}
            className="inline-flex items-center gap-2 self-start text-sm underline-offset-4 hover:underline"
          >
            <ClientCodeBadge code={client.code} color={client.color} />
            {client.name}
          </Link>
          {project.status === "archived" ? (
            <p className="text-sm text-muted-foreground">
              Project ini sudah diarsipkan. Data dan tugasnya tetap tersimpan.
            </p>
          ) : null}
        </div>
        {canManage ? (
          <ProjectActions project={project} clientOptions={clientOptions} />
        ) : null}
      </div>
      <div className="flex flex-col gap-3 rounded-xl border p-4 md:p-6">
        {project.description ? (
          <p className="text-sm whitespace-pre-line">{project.description}</p>
        ) : null}
        {project.aliases.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Nama lain:</span>
            {project.aliases.map((alias) => (
              <Badge key={alias} variant="outline">
                {alias}
              </Badge>
            ))}
          </div>
        ) : null}
        {hasLinks ? (
          <div className="flex flex-wrap gap-4">
            <ProjectLink label="Repo" href={project.repoUrl} />
            <ProjectLink label="Stage" href={project.stageUrl} />
            <ProjectLink label="Production" href={project.prodUrl} />
          </div>
        ) : null}
        {!project.description && project.aliases.length === 0 && !hasLinks ? (
          <p className="text-sm text-muted-foreground">
            Belum ada deskripsi, nama lain, atau link.
            {canManage ? " Tambahkan lewat tombol Ubah." : null}
          </p>
        ) : null}
      </div>
      <Tabs defaultValue="daftar">
        <TabsList>
          <TabsTrigger value="daftar">Daftar tugas</TabsTrigger>
          <TabsTrigger value="board">Board</TabsTrigger>
          <TabsTrigger value="anggota">Anggota ({members.length})</TabsTrigger>
          <TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>
        <TabsContent value="daftar" className="pt-2">
          <Suspense fallback={<Spinner />}>
            <ProjectTasks projectId={project.id} />
          </Suspense>
        </TabsContent>
        <TabsContent value="board" className="pt-2">
          <EmptyState
            icon={Columns3}
            title="Sedang disiapkan"
            description="Papan tugas per status untuk project ini akan hadir pada pembaruan berikutnya."
          />
        </TabsContent>
        <TabsContent value="anggota" className="pt-2">
          <ProjectMembers
            projectId={project.id}
            members={members}
            options={memberOptions}
            canManage={canManage}
          />
        </TabsContent>
        <TabsContent value="riwayat" className="pt-2">
          <Suspense fallback={<Spinner />}>
            <ProjectHistory projectId={project.id} />
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function ProjectPage({
  params,
  searchParams,
}: PageProps<"/projects/[slug]">) {
  return (
    <>
      <Suspense fallback={<Spinner />}>
        <ProjectDetail params={params} />
      </Suspense>
      <Suspense fallback={null}>
        <TaskPanel params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}
