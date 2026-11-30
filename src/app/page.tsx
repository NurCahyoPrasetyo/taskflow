import Link from "next/link";
import { Button } from "@/presentation/components/atoms/button";
import packageJson from "../../package.json";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">TaskFlow</h1>
      <p className="max-w-md text-lg text-muted-foreground">
        Catat dan pantau pekerjaan untuk semua klien di satu tempat.
      </p>
      <div className="flex gap-3">
        <Button asChild size="lg">
          <Link href="/login">Masuk</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/register">Daftar</Link>
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        Versi {packageJson.version}
      </p>
    </main>
  );
}
