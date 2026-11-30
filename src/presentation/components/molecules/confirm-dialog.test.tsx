import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "./confirm-dialog";

function renderDialog(onConfirm = vi.fn()) {
  render(
    <ConfirmDialog
      trigger={<button type="button">Hapus permanen</button>}
      title="Hapus project ini?"
      description="Project yang dihapus permanen tidak bisa dikembalikan."
      confirmLabel="Hapus"
      destructive
      onConfirm={onConfirm}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Hapus permanen" }));
  return onConfirm;
}

describe("ConfirmDialog", () => {
  it("menjalankan aksi setelah dikonfirmasi", () => {
    const onConfirm = renderDialog();

    const dialog = screen.getByRole("alertdialog", {
      name: "Hapus project ini?",
    });
    expect(dialog).toHaveTextContent("tidak bisa dikembalikan");

    fireEvent.click(screen.getByRole("button", { name: "Hapus" }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("tidak menjalankan aksi bila dibatalkan", () => {
    const onConfirm = renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });
});
