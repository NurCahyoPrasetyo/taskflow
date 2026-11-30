import { Suspense } from "react";
import { getRequestContext } from "@/lib/request-context";

// Semua halaman (app) hanya untuk user yang sudah masuk; tanpa sesi valid diarahkan ke /login.
async function RequireSession({ children }: { children: React.ReactNode }) {
  await getRequestContext();
  return children;
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense>
      <RequireSession>{children}</RequireSession>
    </Suspense>
  );
}
