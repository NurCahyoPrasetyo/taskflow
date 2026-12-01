import type { Metadata } from "next";
import { FolderKanban } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { ClientPageDto } from "@/application/dto/client";
import { NotFoundError } from "@/domain/errors/domain-error";
import { getClient, getEntityHistory } from "@/lib/container";
import { getRequestContext } from "@/lib/request-context";
import { CLIENTS_PATH, projectPath } from "@/lib/routes";
import { Badge } from "@/presentation/components/atoms/badge";
import { Button } from "@/presentation/components/atoms/button";
import { Spinner } from "@/presentation/components/atoms/spinner";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/presentation/components/atoms/tabs";
import { ClientCodeBadge } from "@/presentation/components/molecules/client-code-badge";
import { EmptyState } from "@/presentation/components/molecules/empty-state";
import { ProjectStatusBadge } from "@/presentation/components/molecules/project-status-badge";
import { ClientActions } from "@/presentation/components/organisms/client-actions";
import { HistoryTab } from "@/presentation/components/organisms/history-tab";
import { ProjectFormSheet } from "@/presentation/components/organisms/project-form-sheet";

export const metadata: Metadata = { title: "Client · TaskFlow" };

function Info({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm break-words">{value ?? "—"}</dd>
    </div>
  );
}

function ProjectList({
  client,
  projects,
  viewAllProjects,
  canManageProjects,
}: Pick<
  ClientPageDto,
  "client" | "projects" | "viewAllProjects" | "canManageProjects"
>) {
  // Project baru hanya untuk client aktif, sama seperti pilihan client di halaman Project.
  const addButton =
    canManageProjects && client.isActive ? (
      <ProjectFormSheet
        clientOptions={[client]}
        defaultClientId={client.id}
        trigger={
          <Button variant="outline" className="self-start">
            Tambah project
          </Button>
        }
      />
    ) : null;
  return (
    <div className="flex flex-col gap-3">
      {addButton}
      {viewAllProjects ? null : (
        <p className="text-sm text-muted-foreground">
          Kamu melihat project tempat kamu ditambahkan sebagai anggota.
        </p>
      )}
      {projects.length > 0 ? (
        <ul aria-label="Project client" className="flex flex-col gap-2">
          {projects.map((project) => (
            <li
              key={project.id}
              className="flex items-center justify-between gap-2 rounded-xl border px-4 py-3"
            >
              <Link
                href={projectPath(project.slug)}
                className="font-medium underline-offset-4 hover:underline"
              >
                {project.name}
              </Link>
              <ProjectStatusBadge status={project.status} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={FolderKanban}
          title="Belum ada project"
          description="Project untuk client ini akan tampil di sini."
        />
      )}
    </div>
  );
}

async function ClientHistory({ clientId }: { clientId: string }) {
  const ctx = await getRequestContext();
  const entries = await getEntityHistory().execute(ctx, {
    entityType: "client",
    entityId: clientId,
  });
  return <HistoryTab entries={entries} idPrefix="riwayat-client" />;
}

async function ClientDetail({
  params,
}: Pick<PageProps<"/clients/[id]">, "params">) {
  const [ctx, { id }] = await Promise.all([getRequestContext(), params]);
  let page: ClientPageDto;
  try {
    page = await getClient().execute(ctx, { clientId: id });
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
  const { client, projects, viewAllProjects, canManage, canManageProjects } =
    page;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
      <Link
        href={CLIENTS_PATH}
        className="self-start text-sm text-muted-foreground underline-offset-4 hover:underline"
      >
        ← Semua client
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              {client.name}
            </h1>
            <ClientCodeBadge code={client.code} color={client.color} />
            {client.isActive ? null : (
              <Badge variant="destructive">Nonaktif</Badge>
            )}
          </div>
          {client.isActive ? null : (
            <p className="text-sm text-muted-foreground">
              Client ini sudah tidak aktif. Data dan project-nya tetap
              tersimpan.
            </p>
          )}
        </div>
        {canManage ? <ClientActions client={client} /> : null}
      </div>
      <dl className="grid gap-4 rounded-xl border p-4 sm:grid-cols-2 md:p-6 lg:grid-cols-4">
        <Info label="PIC" value={client.picName} />
        <Info label="Email" value={client.email} />
        <Info label="Telepon" value={client.phone} />
        <Info label="Catatan" value={client.notes} />
      </dl>
      <Tabs defaultValue="project">
        <TabsList>
          <TabsTrigger value="project">Project ({projects.length})</TabsTrigger>
          <TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>
        <TabsContent value="project" className="pt-2">
          <ProjectList
            client={client}
            projects={projects}
            viewAllProjects={viewAllProjects}
            canManageProjects={canManageProjects}
          />
        </TabsContent>
        <TabsContent value="riwayat" className="pt-2">
          <Suspense fallback={<Spinner />}>
            <ClientHistory clientId={client.id} />
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function ClientPage({ params }: PageProps<"/clients/[id]">) {
  return (
    <Suspense fallback={<Spinner />}>
      <ClientDetail params={params} />
    </Suspense>
  );
}
