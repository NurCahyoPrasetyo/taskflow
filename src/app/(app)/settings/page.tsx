import type { Metadata } from "next";
import { Suspense } from "react";
import { getRequestContext } from "@/lib/request-context";
import { Spinner } from "@/presentation/components/atoms/spinner";
import { WorkspaceNameForm } from "@/presentation/components/organisms/workspace-name-form";
import { PageLayout } from "@/presentation/components/templates/page-layout";

export const metadata: Metadata = { title: "Pengaturan · TaskFlow" };

async function WorkspaceSettings() {
  const ctx = await getRequestContext();
  return (
    <WorkspaceNameForm
      name={ctx.workspaceName}
      canManage={ctx.can("workspace.manage")}
    />
  );
}

// Anggota, role, dan label menyusul di T-08, T-09, dan T-12.
export default function SettingsPage() {
  return (
    <PageLayout
      title="Pengaturan"
      description="Atur workspace yang kamu pakai bersama tim."
    >
      <section
        aria-labelledby="pengaturan-workspace"
        className="flex max-w-xl flex-col gap-4 rounded-xl border p-4 md:p-6"
      >
        <h2 id="pengaturan-workspace" className="text-base font-medium">
          Workspace
        </h2>
        <Suspense fallback={<Spinner />}>
          <WorkspaceSettings />
        </Suspense>
      </section>
    </PageLayout>
  );
}
