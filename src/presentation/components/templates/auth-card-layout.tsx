import Link from "next/link";
import type { ReactNode } from "react";

/** Kartu di tengah layar dengan logo, untuk halaman Masuk, Daftar, dan undangan. */
export function AuthCardLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-12">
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
