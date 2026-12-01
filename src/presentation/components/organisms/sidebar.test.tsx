import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { activeNavHref, NAV_ITEMS, Sidebar } from "./sidebar";

const pathname = vi.hoisted(() => ({ current: "/today" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }));

describe("Sidebar", () => {
  it("menampilkan semua menu utama", () => {
    render(<Sidebar />);

    const nav = screen.getByRole("navigation", { name: "Menu utama" });
    const labels = within(nav)
      .getAllByRole("link")
      .map((link) => link.textContent);
    expect(labels).toEqual([
      "Hari Ini",
      "Project",
      "Board",
      "Kalender",
      "Laporan",
      "Client",
      "Aktivitas",
      "What's New",
      "Pengaturan",
    ]);
  });

  it("menandai menu yang sedang dibuka, termasuk sub-halamannya", () => {
    pathname.current = "/settings/members";
    render(<Sidebar />);

    expect(screen.getByRole("link", { name: "Pengaturan" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Hari Ini" })).not.toHaveAttribute(
      "aria-current",
    );
  });
});

describe("activeNavHref", () => {
  it("hanya cocok dengan path menu atau turunannya", () => {
    expect(activeNavHref("/today")).toBe("/today");
    expect(activeNavHref("/clients/abc")).toBe("/clients");
    expect(activeNavHref("/boardroom")).toBeNull();
    expect(NAV_ITEMS).toHaveLength(9);
  });
});

describe("badge What's New", () => {
  it("tampil hanya bila ada pembaruan yang belum dibuka", () => {
    pathname.current = "/today";
    const { rerender } = render(<Sidebar />);
    expect(screen.queryByTestId("whats-new-badge")).toBeNull();

    rerender(<Sidebar hasUnseenWhatsNew />);
    const link = screen.getByRole("link", { name: /What's New/ });
    expect(within(link).getByTestId("whats-new-badge")).toBeInTheDocument();
    expect(link).toHaveAccessibleName(/^What's New ?\(ada yang baru\)$/);
  });
});
