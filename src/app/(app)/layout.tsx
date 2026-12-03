import { cache, Suspense } from "react";
import { latestWhatsNewVersion } from "@/content/whats-new";
import { getQuickAddOptions, getWhatsNewStatus } from "@/lib/container";
import { getRequestContext } from "@/lib/request-context";
import { Header } from "@/presentation/components/organisms/header";
import { Sidebar } from "@/presentation/components/organisms/sidebar";
import { AppShell } from "@/presentation/components/templates/app-shell";
import packageJson from "../../../package.json";

// Semua halaman (app) hanya untuk user yang sudah masuk dan punya workspace; tanpa sesi valid
// diarahkan ke /login, belum punya workspace diarahkan ke /onboarding.
async function RequireSession({ children }: { children: React.ReactNode }) {
  await getRequestContext();
  return children;
}

async function CurrentUserHeader() {
  const ctx = await getRequestContext();
  const quickAdd = await getQuickAddOptions().execute(ctx);
  return (
    <Header
      user={{ name: ctx.user.name, email: ctx.user.email }}
      quickAdd={quickAdd}
    />
  );
}

// Sidebar dirender dua kali (desktop + laci HP); status cukup dibaca sekali per request.
const hasUnseenWhatsNew = cache(async () => {
  const ctx = await getRequestContext();
  const { hasUnseen } = await getWhatsNewStatus().execute(ctx, {
    latestVersion: latestWhatsNewVersion,
  });
  return hasUnseen;
});

async function SidebarWithUpdates() {
  const [{ workspaceName }, hasUnseen] = await Promise.all([
    getRequestContext(),
    hasUnseenWhatsNew(),
  ]);
  return (
    <Sidebar hasUnseenWhatsNew={hasUnseen} workspaceName={workspaceName} />
  );
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <AppShell
      sidebar={
        <Suspense fallback={<Sidebar />}>
          <SidebarWithUpdates />
        </Suspense>
      }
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
