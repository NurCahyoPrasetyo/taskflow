import type { Metadata } from "next";
import { FolderKanban } from "lucide-react";
import { Suspense } from "react";
import { listProjects } from "@/lib/container";
import { getRequestContext } from "@/lib/request-context";
import { PROJECTS_PATH } from "@/lib/routes";
import { Button } from "@/presentation/components/atoms/button";
import { Spinner } from "@/presentation/components/atoms/spinner";
import { EmptyState } from "@/presentation/components/molecules/empty-state";
import { ProjectFilters } from "@/presentation/components/molecules/project-filters";
import { ProjectFormSheet } from "@/presentation/components/organisms/project-form-sheet";
import { ProjectTable } from "@/presentation/components/organisms/project-table";
import { PageLayout } from "@/presentation/components/templates/page-layout";

export const metadata: Metadata = { title: "Project · TaskFlow" };

type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

async function ProjectResults({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [ctx, params] = await Promise.all([getRequestContext(), searchParams]);
  const { projects, filter, viewAll, canManage, clientOptions } =
    await listProjects().execute(ctx, {
      search: first(params.search),
      status: first(params.status),
    });
  const filtered = Boolean(filter.search) || filter.status !== "active";
  const addButton = canManage ? (
    <ProjectFormSheet
      clientOptions={clientOptions}
      trigger={<Button>Tambah project</Button>}
    />
  ) : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <ProjectFilters action={PROJECTS_PATH} values={filter} />
        {addButton}
      </div>
      {viewAll ? null : (
        <p className="text-sm text-muted-foreground">
          Kamu melihat project tempat kamu ditambahkan sebagai anggota.
        </p>
      )}
      {projects.length > 0 ? (
        <ProjectTable projects={projects} />
      ) : (
        <EmptyState
          icon={FolderKanban}
          title={filtered ? "Tidak ada yang cocok" : "Belum ada project aktif"}
          description={
            filtered
              ? "Coba kata kunci lain atau hapus filter."
              : viewAll
                ? "Buat project untuk mengelompokkan tugas per client. Project yang diarsipkan bisa dilihat lewat pilihan Status."
                : "Minta Owner atau Admin menambahkanmu ke project."
          }
        />
      )}
    </div>
  );
}

export default function ProjectsPage({ searchParams }: PageProps<"/projects">) {
  return (
    <PageLayout title="Project" description="Semua pekerjaan per project.">
      <Suspense fallback={<Spinner />}>
        <ProjectResults searchParams={searchParams} />
      </Suspense>
    </PageLayout>
  );
}
