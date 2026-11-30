"use client";

import { useCallback } from "react";
import { toast } from "sonner";

/** PRD: setiap hapus/pindah status bisa diurungkan selama 5 detik. */
export const UNDO_TOAST_DURATION_MS = 5000;

/**
 * Menampilkan toast dengan tombol **Urungkan**. `onUndo` memanggil aksi kebalikan
 * (misal restore task) lewat server action milik organism pemanggil.
 */
export function useUndoToast() {
  return useCallback(
    (message: string, onUndo: () => void) =>
      toast(message, {
        duration: UNDO_TOAST_DURATION_MS,
        action: { label: "Urungkan", onClick: onUndo },
      }),
    [],
  );
}
