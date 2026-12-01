import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ActivityItemDto } from "@/application/dto/activity";
import { HistoryTab } from "./history-tab";

const item = (
  id: string,
  createdAt: string,
  summary: string,
): ActivityItemDto => ({
  id,
  summary,
  actorName: "Sari",
  entityType: "workspace",
  entityId: "ws-1",
  action: "updated",
  changes: null,
  createdAt,
});

describe("HistoryTab", () => {
  it("dikelompokkan per hari WIB dengan jam WIB", () => {
    render(
      <HistoryTab
        entries={[
          // 2 Des 00.30 WIB dan 1 Des 23.30 WIB: beda hari walau tanggal UTC sama.
          item(
            "b",
            "2026-12-01T17:30:00Z",
            'Sari mengubah nama workspace dari "A" menjadi "B"',
          ),
          item("a", "2026-12-01T16:30:00Z", 'Sari membuat workspace "A"'),
        ]}
      />,
    );

    const days = screen.getAllByRole("heading", { level: 3 });
    expect(days.map((day) => day.textContent)).toEqual([
      "Rabu, 02 Desember 2026",
      "Selasa, 01 Desember 2026",
    ]);
    const firstDay = screen.getByRole("region", {
      name: days[0]!.textContent!,
    });
    expect(
      within(firstDay).getByText(
        'Sari mengubah nama workspace dari "A" menjadi "B"',
      ),
    ).toBeInTheDocument();
    expect(within(firstDay).getByText("00.30")).toHaveAttribute(
      "datetime",
      "2026-12-01T17:30:00Z",
    );
  });

  it("menampilkan keadaan kosong", () => {
    render(<HistoryTab entries={[]} />);
    expect(screen.getByText("Belum ada riwayat")).toBeInTheDocument();
  });
});
