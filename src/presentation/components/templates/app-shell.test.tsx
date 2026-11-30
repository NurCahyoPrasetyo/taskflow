import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SidebarNav } from "../organisms/sidebar";
import { AppShell } from "./app-shell";

function renderShell() {
  render(
    <AppShell
      sidebar={<SidebarNav activeHref="/today" />}
      header={<span>Bar atas</span>}
      version="9.9.9"
    >
      <h1>Isi halaman</h1>
    </AppShell>,
  );
}

describe("AppShell", () => {
  it("menampilkan sidebar, bar atas, isi, dan versi di footer", () => {
    renderShell();

    expect(
      screen.getByRole("navigation", { name: "Menu utama" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Bar atas")).toBeInTheDocument();
    expect(
      within(screen.getByRole("main")).getByRole("heading", {
        name: "Isi halaman",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toHaveTextContent(
      "TaskFlow versi 9.9.9",
    );
    expect(
      screen.getByRole("link", { name: "Langsung ke isi" }),
    ).toHaveAttribute("href", "#isi");
  });

  it("di HP menu dibuka dari tombol dan tertutup setelah memilih menu", () => {
    renderShell();

    fireEvent.click(screen.getByRole("button", { name: "Buka menu" }));
    const drawer = screen.getByRole("dialog", { name: "Menu" });
    const link = within(drawer).getByRole("link", { name: "Kalender" });
    link.addEventListener("click", (event) => event.preventDefault());

    fireEvent.click(link);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
