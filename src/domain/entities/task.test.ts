import { describe, expect, it } from "vitest";
import { TaskStatusTransitionError } from "../errors/domain-error";
import type { TaskStatus } from "../value-objects/task-status";
import {
  allowedNextStatuses,
  canChangeTaskStatus,
  changeTaskStatus,
  taskIndicators,
  taskSnapshot,
  type TaskStatusState,
} from "./task";

const at = (iso: string) => new Date(iso);
const fresh = (status: TaskStatus = "todo"): TaskStatusState => ({
  status,
  startedAt: null,
  completedAt: null,
});

describe("aturan pindah status", () => {
  it("tugas yang masih berjalan boleh pindah ke status lain mana pun", () => {
    for (const from of ["todo", "in_progress", "blocked"] as const) {
      expect(allowedNextStatuses(from)).toHaveLength(4);
      expect(canChangeTaskStatus(from, from)).toBe(false);
    }
  });

  it("tugas yang ditutup hanya bisa dibuka lagi", () => {
    expect(allowedNextStatuses("done")).toEqual(["todo", "in_progress"]);
    expect(allowedNextStatuses("dropped")).toEqual(["todo", "in_progress"]);
    expect(canChangeTaskStatus("done", "blocked")).toBe(false);
    expect(canChangeTaskStatus("done", "dropped")).toBe(false);
    expect(canChangeTaskStatus("dropped", "done")).toBe(false);
  });

  it("transisi yang tidak diizinkan melempar TaskStatusTransitionError", () => {
    expect(() =>
      changeTaskStatus(fresh("done"), "blocked", at("2026-12-01T03:00:00Z")),
    ).toThrow(TaskStatusTransitionError);
    expect(() =>
      changeTaskStatus(fresh("todo"), "todo", at("2026-12-01T03:00:00Z")),
    ).toThrow(TaskStatusTransitionError);
  });
});

describe("changeTaskStatus mengisi waktu mulai/selesai", () => {
  const t1 = at("2026-12-01T03:00:00Z");
  const t2 = at("2026-12-03T03:00:00Z");
  const t3 = at("2026-12-05T03:00:00Z");

  it("Dikerjakan mengisi startedAt sekali; kembali ke Belum mulai tetap menyimpannya", () => {
    const started = changeTaskStatus(fresh(), "in_progress", t1);
    expect(started).toEqual({
      status: "in_progress",
      startedAt: t1,
      completedAt: null,
    });
    const paused = changeTaskStatus(started, "todo", t2);
    expect(paused).toEqual({
      status: "todo",
      startedAt: t1,
      completedAt: null,
    });
    expect(changeTaskStatus(paused, "in_progress", t3).startedAt).toBe(t1);
  });

  it("Selesai mengisi completedAt (dan startedAt bila langsung selesai)", () => {
    expect(changeTaskStatus(fresh(), "done", t1)).toEqual({
      status: "done",
      startedAt: t1,
      completedAt: t1,
    });
  });

  it("dibuka lagi dari Selesai mengosongkan completedAt", () => {
    const done = changeTaskStatus(fresh("in_progress"), "done", t2);
    expect(changeTaskStatus(done, "in_progress", t3)).toEqual({
      status: "in_progress",
      startedAt: t2,
      completedAt: null,
    });
  });

  it("Tertahan dan Dibatalkan tidak menandai tugas dimulai/selesai", () => {
    expect(changeTaskStatus(fresh(), "blocked", t1)).toEqual(fresh("blocked"));
    expect(changeTaskStatus(fresh(), "dropped", t1)).toEqual(fresh("dropped"));
  });
});

describe("taskIndicators", () => {
  const base = {
    status: "todo" as TaskStatus,
    dueDate: null as string | null,
    startedAt: null as Date | null,
    createdAt: at("2026-09-01T03:00:00Z"),
  };

  it("terlambat bila tenggat sebelum hari ini dan belum ditutup", () => {
    expect(
      taskIndicators({ ...base, dueDate: "2026-11-28" }, "2026-12-01"),
    ).toEqual({ overdueDays: 3, pendingDays: null });
    expect(
      taskIndicators({ ...base, dueDate: "2026-12-01" }, "2026-12-01")
        .overdueDays,
    ).toBeNull();
    expect(
      taskIndicators(
        { ...base, status: "done", dueDate: "2026-11-01" },
        "2026-12-01",
      ),
    ).toEqual({ overdueDays: null, pendingDays: null });
  });

  it("tertunda: Belum mulai yang pernah dikerjakan, dihitung sejak mulai (hari Jakarta)", () => {
    // 2026-09-21T20:00Z = 22 September di Jakarta.
    const startedAt = at("2026-09-21T20:00:00Z");
    expect(
      taskIndicators({ ...base, startedAt }, "2026-12-01").pendingDays,
    ).toBe(70);
    expect(taskIndicators(base, "2026-12-01").pendingDays).toBeNull();
  });

  it("tertunda: Tertahan yang belum pernah dimulai dihitung sejak dibuat", () => {
    expect(
      taskIndicators({ ...base, status: "blocked" }, "2026-09-11").pendingDays,
    ).toBe(10);
    expect(
      taskIndicators({ ...base, status: "blocked" }, "2026-09-01").pendingDays,
    ).toBeNull();
  });

  it("Dikerjakan tidak dihitung tertunda", () => {
    expect(
      taskIndicators(
        { ...base, status: "in_progress", startedAt: base.createdAt },
        "2026-12-01",
      ).pendingDays,
    ).toBeNull();
  });
});

describe("taskSnapshot", () => {
  it("label diurutkan, tanpa label = null", () => {
    const fields = {
      title: "Fix PDF",
      description: null,
      priority: 1 as const,
      dueDate: null,
      assigneeId: "user-1",
    };
    expect(taskSnapshot(fields, ["ui", "bug"]).labels).toEqual(["bug", "ui"]);
    expect(taskSnapshot(fields, []).labels).toBeNull();
  });
});
