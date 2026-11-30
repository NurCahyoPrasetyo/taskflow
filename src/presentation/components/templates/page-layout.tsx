import type { ReactNode } from "react";

type PageLayoutProps = {
  title: string;
  /** Teks pendek di bawah judul. */
  description?: ReactNode;
  /** Tombol aksi di kanan judul. */
  actions?: ReactNode;
  children?: ReactNode;
};

/** Judul + isi halaman di dalam AppShell dengan lebar dan jarak yang seragam. */
export function PageLayout({
  title,
  description,
  actions,
  children,
}: PageLayoutProps) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {description ? (
            <p className="text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {actions}
      </div>
      {children}
    </div>
  );
}
