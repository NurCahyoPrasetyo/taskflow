import { Suspense } from "react";
import { getRequestContext } from "@/lib/request-context";
import { Header } from "@/presentation/components/organisms/header";
import { Sidebar } from "@/presentation/components/organisms/sidebar";
import { AppShell } from "@/presentation/components/templates/app-shell";
import packageJson from "../../../package.json";

// Semua halaman (app) hanya untuk user yang sudah masuk; tanpa sesi valid diarahkan ke /login.
async function RequireSession({ children }: { children: React.ReactNode }) {
  await getRequestContext();
  return children;
}

async function CurrentUserHeader() {
  const { user } = await getRequestContext();
  return <Header user={{ name: user.name, email: user.email }} />;
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <AppShell
      sidebar={<Sidebar />}
      header={
        <Suspense fallback={<Header user={null} />}>
          <CurrentUserHeader />
        </Suspense>
      }
      version={packageJson.version}
    >
      <Suspense>
        <RequireSession>{children}</RequireSession>
      </Suspense>
    </AppShell>
  );
}
