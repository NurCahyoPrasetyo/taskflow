import { Construction } from "lucide-react";
import { EmptyState } from "../molecules/empty-state";
import { PageLayout } from "./page-layout";

/** Halaman menu yang fiturnya belum dibuat, agar menu tidak berujung halaman kosong. */
export function ComingSoonPage({ title }: { title: string }) {
  return (
    <PageLayout title={title}>
      <EmptyState
        icon={Construction}
        title="Sedang disiapkan"
        description="Fitur ini akan hadir di pembaruan berikutnya."
      />
    </PageLayout>
  );
}
