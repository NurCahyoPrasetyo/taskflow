import type { Metadata } from "next";
import { ComingSoonPage } from "@/presentation/components/templates/coming-soon-page";

export const metadata: Metadata = { title: "What's New · TaskFlow" };

// Sementara sampai T-05.
export default function WhatsNewPage() {
  return <ComingSoonPage title="What's New" />;
}
