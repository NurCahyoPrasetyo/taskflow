import type { Metadata } from "next";
import { Suspense } from "react";
import { getRequestContext } from "@/lib/request-context";
import { SignOutButton } from "@/presentation/components/organisms/sign-out-button";

export const metadata: Metadata = { title: "Hari Ini · TaskFlow" };

async function Greeting() {
  const { user } = await getRequestContext();
  return <>Halo, {user.name}.</>;
}

export default function TodayPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-10">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Hari Ini</h1>
          <p className="text-sm text-muted-foreground">
            <Suspense fallback="Halo.">
              <Greeting />
            </Suspense>{" "}
            Daftar pekerjaanmu akan tampil di sini.
          </p>
        </div>
        <SignOutButton />
      </header>
    </main>
  );
}
