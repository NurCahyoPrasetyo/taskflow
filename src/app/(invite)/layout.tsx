import { AuthCardLayout } from "@/presentation/components/templates/auth-card-layout";

// Terpisah dari (auth): halaman undangan juga dibuka user yang sudah masuk.
export default function InviteLayout({ children }: LayoutProps<"/">) {
  return <AuthCardLayout>{children}</AuthCardLayout>;
}
