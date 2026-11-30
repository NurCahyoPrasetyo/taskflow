"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import { Menu } from "lucide-react";
import { Button } from "../atoms/button";
import { Icon } from "../atoms/icon";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "../atoms/sheet";

type AppShellProps = {
  /** Isi sidebar; di HP tampil sebagai laci yang dibuka dari tombol menu. */
  sidebar: ReactNode;
  /** Isi bar atas di samping tombol menu. */
  header: ReactNode;
  /** Versi aplikasi untuk footer. */
  version: string;
  children: ReactNode;
};

/** Kerangka semua halaman (app): sidebar + bar atas + isi + footer. */
export function AppShell({
  sidebar,
  header,
  version,
  children,
}: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  // Tutup laci setelah memilih menu agar halaman tujuan langsung terlihat.
  const closeOnLink = (event: MouseEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest("a")) setMenuOpen(false);
  };

  return (
    <div className="flex flex-1">
      <a
        href="#isi"
        className="sr-only z-50 rounded-lg bg-background px-3 py-2 text-sm focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:ring-3 focus:ring-ring/50"
      >
        Langsung ke isi
      </a>
      <aside className="sticky top-0 hidden h-svh w-60 shrink-0 flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex">
        {sidebar}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background px-4">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon-lg"
                className="md:hidden"
                aria-label="Buka menu"
              >
                <Icon icon={Menu} className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              aria-describedby={undefined}
              className="w-72 gap-0 bg-sidebar p-0 text-sidebar-foreground"
              onClickCapture={closeOnLink}
            >
              <SheetTitle className="sr-only">Menu</SheetTitle>
              {sidebar}
            </SheetContent>
          </Sheet>
          {header}
        </header>
        <main id="isi" className="flex flex-1 flex-col">
          {children}
        </main>
        <footer className="border-t px-4 py-3 text-xs text-muted-foreground">
          TaskFlow versi {version}
        </footer>
      </div>
    </div>
  );
}
