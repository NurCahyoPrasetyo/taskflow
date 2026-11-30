import packageJson from "../../package.json";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">TaskFlow</h1>
      <p className="max-w-md text-lg text-muted-foreground">
        Catat dan pantau pekerjaan untuk semua klien di satu tempat. Sedang
        disiapkan, sebentar lagi bisa dipakai.
      </p>
      <p className="text-sm text-muted-foreground">
        Versi {packageJson.version}
      </p>
    </main>
  );
}
