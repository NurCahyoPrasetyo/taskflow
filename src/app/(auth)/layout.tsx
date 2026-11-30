import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getOptionalRequestContext } from "@/lib/request-context";
import { APP_HOME_PATH } from "@/lib/routes";

async function RedirectIfSignedIn() {
  if (await getOptionalRequestContext()) redirect(APP_HOME_PATH);
  return null;
}

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-12">
      <Suspense>
        <RedirectIfSignedIn />
      </Suspense>
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Link
          href="/"
          className="text-center text-2xl font-semibold tracking-tight"
        >
          TaskFlow
        </Link>
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          {children}
        </div>
      </div>
    </main>
  );
}
