import type { Metadata } from "next";
import { Suspense } from "react";
import { isInvitePath } from "@/lib/routes";
import { RegisterForm } from "@/presentation/components/organisms/register-form";

export const metadata: Metadata = { title: "Daftar · TaskFlow" };

// Hanya tujuan link undangan yang dibawa; selain itu user baru selalu ke onboarding.
async function NextField({
  searchParams,
}: Pick<PageProps<"/register">, "searchParams">) {
  const { next } = await searchParams;
  return isInvitePath(next) ? (
    <input type="hidden" name="next" value={next} />
  ) : null;
}

export default function RegisterPage({ searchParams }: PageProps<"/register">) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold">Buat akun</h1>
        <p className="text-sm text-muted-foreground">
          Daftar gratis untuk mulai mencatat pekerjaan.
        </p>
      </div>
      <RegisterForm
        hiddenFields={
          <Suspense>
            <NextField searchParams={searchParams} />
          </Suspense>
        }
      />
    </div>
  );
}
