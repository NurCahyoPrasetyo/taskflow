import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TASK_STATUSES } from "@/domain/value-objects/task-status";
import { PriorityBadge } from "./priority-badge";
import { StatusPill } from "./status-pill";

describe("StatusPill", () => {
  it.each([
    ["todo", "Belum mulai"],
    ["in_progress", "Dikerjakan"],
    ["blocked", "Tertahan"],
    ["done", "Selesai"],
    ["dropped", "Dibatalkan"],
  ] as const)("status %s tampil sebagai %s", (status, label) => {
    render(<StatusPill status={status} />);

    expect(screen.getByText(label)).toHaveAttribute("data-status", status);
  });

  it("punya label untuk setiap status di domain", () => {
    for (const status of TASK_STATUSES) {
      const { container, unmount } = render(<StatusPill status={status} />);
      expect(container.firstElementChild?.textContent).not.toBe("");
      unmount();
    }
  });
});

describe("PriorityBadge", () => {
  it.each([
    [0, "P0Mendesak"],
    [1, "P1Tinggi"],
    [2, "P2Sedang"],
    [3, "P3Rendah"],
    [4, "P4Sangat rendah"],
  ] as const)("prioritas %i menampilkan kode dan teks", (priority, text) => {
    const { container } = render(<PriorityBadge priority={priority} />);

    expect(container.firstElementChild).toHaveTextContent(text);
    expect(container.firstElementChild).toHaveAttribute(
      "data-priority",
      String(priority),
    );
  });
});
