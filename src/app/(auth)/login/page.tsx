import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/presentation/components/organisms/login-form";

export const metadata: Metadata = { title: "Masuk · TaskFlow" };

// Hanya input tersembunyi ini yang menunggu searchParams; form-nya langsung tampil dan
// tidak diganti saat `next` selesai dibaca.
async function NextField({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  const { next } = await searchParams;
  return typeof next === "string" ? (
    <input type="hidden" name="next" value={next} />
  ) : null;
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
      <LoginForm
        hiddenFields={
          <Suspense>
            <NextField searchParams={searchParams} />
          </Suspense>
        }
      />
    </div>
  );
}
