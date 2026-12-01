import type { Metadata } from "next";
import { FolderKanban } from "lucide-react";
import { Suspense } from "react";
import { listProjects } from "@/lib/container";
import { getRequestContext } from "@/lib/request-context";
import { Spinner } from "@/presentation/components/atoms/spinner";
import { EmptyState } from "@/presentation/components/molecules/empty-state";
import { PageLayout } from "@/presentation/components/templates/page-layout";

export const metadata: Metadata = { title: "Project · TaskFlow" };

async function ProjectList() {
  const ctx = await getRequestContext();
  const { projects, viewAll } = await listProjects().execute(ctx);

  return (
    <div className="flex flex-col gap-4">
      {viewAll ? null : (
        <p className="text-sm text-muted-foreground">
          Kamu melihat project tempat kamu ditambahkan sebagai anggota.
        </p>
      )}
      {projects.length > 0 ? (
        <ul aria-label="Daftar project" className="flex flex-col gap-2">
          {projects.map((project) => (
            <li
              key={project.id}
              className="flex flex-col gap-0.5 rounded-xl border px-4 py-3"
            >
              <span className="font-medium">{project.name}</span>
              <span className="text-sm text-muted-foreground">
                {project.clientName}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={FolderKanban}
          title="Belum ada project"
          description={
            viewAll
              ? "Project yang dibuat di workspace ini akan tampil di sini."
              : "Minta Owner atau Admin menambahkanmu ke project."
          }
        />
      )}
    </div>
  );
}

// Daftar sederhana; detail, tambah, dan arsip project menyusul di T-11.
export default function ProjectsPage() {
  return (
    <PageLayout title="Project" description="Semua pekerjaan per project.">
      <Suspense fallback={<Spinner />}>
        <ProjectList />
      </Suspense>
    </PageLayout>
  );
}
