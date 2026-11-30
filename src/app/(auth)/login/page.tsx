import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/presentation/components/organisms/login-form";

export const metadata: Metadata = { title: "Masuk · TaskFlow" };

async function LoginFormWithNext({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  const { next } = await searchParams;
  return <LoginForm next={typeof next === "string" ? next : undefined} />;
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold">Masuk</h1>
        <p className="text-sm text-muted-foreground">
          Masuk untuk melihat pekerjaanmu hari ini.
        </p>
      </div>
      <Suspense fallback={<LoginForm />}>
        <LoginFormWithNext searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
