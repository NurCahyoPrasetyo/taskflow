import { Suspense } from "react";
import { getUserContext } from "@/lib/request-context";

// Onboarding hanya untuk user yang sudah masuk; tanpa sesi valid diarahkan ke /login.
async function RequireUser() {
  await getUserContext();
  return null;
}

export default function OnboardingRootLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-12">
      <Suspense>
        <RequireUser />
      </Suspense>
      <div className="flex w-full max-w-md flex-col gap-6">
        <p className="text-center text-2xl font-semibold tracking-tight">
          TaskFlow
        </p>
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          {children}
        </div>
      </div>
    </main>
  );
}
