import type { Metadata } from "next";
import { whatsNew } from "@/content/whats-new";
import { WhatsNewEntryCard } from "@/presentation/components/molecules/whats-new-entry-card";
import { MarkWhatsNewSeen } from "@/presentation/components/organisms/mark-whats-new-seen";
import { PageLayout } from "@/presentation/components/templates/page-layout";

export const metadata: Metadata = { title: "What's New · TaskFlow" };

export default function WhatsNewPage() {
  return (
    <PageLayout
      title="What's New"
      description="Apa saja yang baru dan berubah di setiap versi TaskFlow."
    >
      <div className="flex flex-col gap-4">
        {whatsNew.map((entry) => (
          <WhatsNewEntryCard key={entry.version} entry={entry} />
        ))}
      </div>
      <MarkWhatsNewSeen />
    </PageLayout>
  );
}
