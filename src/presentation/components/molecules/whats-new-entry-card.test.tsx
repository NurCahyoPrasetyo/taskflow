import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { formatReleaseDate, WhatsNewEntryCard } from "./whats-new-entry-card";

describe("WhatsNewEntryCard", () => {
  it("menampilkan versi, tanggal, judul, dan label tiap perubahan", () => {
    render(
      <WhatsNewEntryCard
        entry={{
          version: "0.5.0",
          date: "2026-11-30",
          title: "Kabar pembaruan",
          items: [
            { type: "baru", text: "Halaman baru." },
            { type: "peningkatan", text: "Lebih cepat." },
            { type: "perbaikan", text: "Tombol tidak macet lagi." },
          ],
        }}
      />,
    );

    const card = screen.getByRole("article", { name: "Kabar pembaruan" });
    expect(card).toHaveTextContent("Versi 0.5.0 · 30 November 2026");
    const labels = within(card)
      .getAllByRole("listitem")
      .map((item) => item.textContent);
    expect(labels).toEqual([
      "BaruHalaman baru.",
      "PeningkatanLebih cepat.",
      "PerbaikanTombol tidak macet lagi.",
    ]);
  });
});

describe("formatReleaseDate", () => {
  it("memakai format tanggal Indonesia tanpa geser zona waktu", () => {
    expect(formatReleaseDate("2026-01-01")).toBe("1 Januari 2026");
  });
});
