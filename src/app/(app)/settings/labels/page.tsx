import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { listLabels } from "@/lib/container";
import { getRequestContext } from "@/lib/request-context";
import { Spinner } from "@/presentation/components/atoms/spinner";
import { CreateLabelForm } from "@/presentation/components/organisms/create-label-form";
import { LabelItem } from "@/presentation/components/organisms/label-item";
import { PageLayout } from "@/presentation/components/templates/page-layout";

export const metadata: Metadata = { title: "Label · Pengaturan · TaskFlow" };

async function LabelSettings() {
  const ctx = await getRequestContext();
  const { labels, canManage } = await listLabels().execute(ctx);

  return (
    <>
      <section
        aria-labelledby="daftar-label"
        className="flex max-w-xl flex-col gap-4"
      >
        <h2 id="daftar-label" className="text-base font-medium">
          Label yang ada
        </h2>
        {canManage ? null : (
          <p className="text-sm text-muted-foreground">
            Kamu bisa memakai label ini di tugas. Hanya anggota dengan akses
            &ldquo;Ubah pengaturan workspace&rdquo; yang bisa mengubahnya.
          </p>
        )}
        {labels.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {labels.map((label) => (
              <LabelItem key={label.id} label={label} canManage={canManage} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            Belum ada label. Label membantu mengelompokkan tugas, misal bug,
            fitur, atau deploy.
          </p>
        )}
      </section>
      {canManage ? (
        <section
          aria-labelledby="tambah-label"
          className="flex max-w-xl flex-col gap-4 rounded-xl border p-4 md:p-6"
        >
          <h2 id="tambah-label" className="text-base font-medium">
            Tambah label
          </h2>
          <CreateLabelForm />
        </section>
      ) : null}
    </>
  );
}

export default function LabelsPage() {
  return (
    <PageLayout
      title="Label"
      description={
        <>
          Label untuk mengelompokkan tugas.{" "}
          <Link href="/settings" className="underline underline-offset-4">
            Kembali ke Pengaturan
          </Link>
        </>
      }
    >
      <Suspense fallback={<Spinner />}>
        <LabelSettings />
      </Suspense>
    </PageLayout>
  );
}
