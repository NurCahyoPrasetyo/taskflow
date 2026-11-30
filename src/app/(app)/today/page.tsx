import type { Metadata } from "next";
import { Suspense } from "react";
import { getRequestContext } from "@/lib/request-context";
import { EmptyState } from "@/presentation/components/molecules/empty-state";
import { PageLayout } from "@/presentation/components/templates/page-layout";

export const metadata: Metadata = { title: "Hari Ini · TaskFlow" };

async function Greeting() {
  const { user } = await getRequestContext();
  return <>Halo, {user.name}.</>;
}

export default function TodayPage() {
  return (
    <PageLayout
      title="Hari Ini"
      description={
        <Suspense fallback="Halo.">
          <Greeting />
        </Suspense>
      }
    >
      <EmptyState
        title="Belum ada pekerjaan untuk hari ini"
        description="Daftar pekerjaanmu akan tampil di sini."
      />
    </PageLayout>
  );
}
