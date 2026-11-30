import type { Metadata } from "next";
import { RegisterForm } from "@/presentation/components/organisms/register-form";

export const metadata: Metadata = { title: "Daftar · TaskFlow" };

export default function RegisterPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold">Buat akun</h1>
        <p className="text-sm text-muted-foreground">
          Daftar gratis untuk mulai mencatat pekerjaan.
        </p>
      </div>
      <RegisterForm />
    </div>
  );
}
