import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EmptyState } from "./empty-state";
import { SearchBox } from "./search-box";

describe("SearchBox", () => {
  it("punya label, placeholder, dan petunjuk pintasan", () => {
    const onChange = vi.fn();
    render(
      <SearchBox
        label="Cari tugas"
        shortcut={["Ctrl", "K"]}
        onChange={onChange}
      />,
    );

    const input = screen.getByRole("searchbox", { name: "Cari tugas" });
    expect(input).toHaveAttribute("placeholder", "Cari tugas…");
    expect(screen.getByText("Ctrl")).toBeInTheDocument();
    expect(screen.getByText("K")).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "deploy" } });
    expect(onChange).toHaveBeenCalled();
  });
});

describe("EmptyState", () => {
  it("menampilkan judul, keterangan, dan aksi", () => {
    render(
      <EmptyState
        title="Belum ada tugas"
        description="Tambahkan tugas pertamamu."
        action={<button type="button">Tambah tugas</button>}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Belum ada tugas" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Tambahkan tugas pertamamu.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Tambah tugas" }),
    ).toBeInTheDocument();
  });
});
