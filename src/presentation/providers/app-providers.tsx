"use client";

import type { ReactNode } from "react";
import { ThemeProvider } from "next-themes";
import { Toaster } from "../components/atoms/sonner";

/**
 * Provider global: tema terang/gelap/ikuti perangkat (kelas `dark` di <html>,
 * disimpan di browser) dan wadah toast.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
      <Toaster position="bottom-center" closeButton />
    </ThemeProvider>
  );
}
