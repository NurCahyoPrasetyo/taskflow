import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UNDO_TOAST_DURATION_MS, useUndoToast } from "./use-undo-toast";

const toast = vi.hoisted(() => vi.fn());
vi.mock("sonner", () => ({ toast }));

describe("useUndoToast", () => {
  it("menampilkan toast 5 detik dengan tombol Urungkan", () => {
    const onUndo = vi.fn();
    const { result } = renderHook(() => useUndoToast());

    result.current("Tugas dipindah ke Selesai", onUndo);

    expect(toast).toHaveBeenCalledWith("Tugas dipindah ke Selesai", {
      duration: UNDO_TOAST_DURATION_MS,
      action: { label: "Urungkan", onClick: onUndo },
    });
    expect(UNDO_TOAST_DURATION_MS).toBe(5000);
  });
});
