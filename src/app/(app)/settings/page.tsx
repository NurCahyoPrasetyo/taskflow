import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getEntityHistory } from "@/lib/container";
import { getRequestContext } from "@/lib/request-context";
import { LABELS_PATH, MEMBERS_PATH } from "@/lib/routes";
import { Spinner } from "@/presentation/components/atoms/spinner";
import { HistoryTab } from "@/presentation/components/organisms/history-tab";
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

async function WorkspaceHistory() {
  const ctx = await getRequestContext();
  const entries = await getEntityHistory().execute(ctx, {
    entityType: "workspace",
    entityId: ctx.workspaceId,
  });
  return <HistoryTab entries={entries} idPrefix="riwayat-workspace" />;
}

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
      <section
        aria-labelledby="pengaturan-anggota"
        className="flex max-w-xl flex-col gap-2 rounded-xl border p-4 md:p-6"
      >
        <h2 id="pengaturan-anggota" className="text-base font-medium">
          Anggota
        </h2>
        <p className="text-sm text-muted-foreground">
          Undang orang ke workspace, ubah role, atau nonaktifkan anggota.
        </p>
        <Link
          href={MEMBERS_PATH}
          className="self-start text-sm font-medium underline underline-offset-4"
        >
          Atur anggota
        </Link>
      </section>
      <section
        aria-labelledby="pengaturan-role"
        className="flex max-w-xl flex-col gap-2 rounded-xl border p-4 md:p-6"
      >
        <h2 id="pengaturan-role" className="text-base font-medium">
          Role &amp; akses
        </h2>
        <p className="text-sm text-muted-foreground">
          Atur apa saja yang boleh dilakukan Owner, Admin, Member, dan role
          buatan sendiri.
        </p>
        <Link
          href="/settings/roles"
          className="self-start text-sm font-medium underline underline-offset-4"
        >
          Atur role
        </Link>
      </section>
      <section
        aria-labelledby="pengaturan-label"
        className="flex max-w-xl flex-col gap-2 rounded-xl border p-4 md:p-6"
      >
        <h2 id="pengaturan-label" className="text-base font-medium">
          Label
        </h2>
        <p className="text-sm text-muted-foreground">
          Buat label seperti bug, fitur, atau deploy untuk mengelompokkan tugas.
        </p>
        <Link
          href={LABELS_PATH}
          className="self-start text-sm font-medium underline underline-offset-4"
        >
          Atur label
        </Link>
      </section>
      <section
        aria-labelledby="riwayat-workspace"
        className="flex max-w-xl flex-col gap-4"
      >
        <h2 id="riwayat-workspace" className="text-base font-medium">
          Riwayat workspace
        </h2>
        <Suspense fallback={<Spinner />}>
          <WorkspaceHistory />
        </Suspense>
      </section>
    </PageLayout>
  );
}
