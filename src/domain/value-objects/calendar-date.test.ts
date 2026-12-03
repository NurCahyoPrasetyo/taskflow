import { describe, expect, it } from "vitest";
import { daysBetween, isCalendarDate, jakartaDate } from "./calendar-date";

describe("calendar-date", () => {
  it("jakartaDate memakai UTC+7", () => {
    expect(jakartaDate(new Date("2026-12-01T16:59:59Z"))).toBe("2026-12-01");
    expect(jakartaDate(new Date("2026-12-01T17:00:00Z"))).toBe("2026-12-02");
  });

  it("daysBetween menghitung hari kalender", () => {
    expect(daysBetween("2026-11-28", "2026-12-01")).toBe(3);
    expect(daysBetween("2026-12-01", "2026-11-28")).toBe(-3);
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
  });

  it("isCalendarDate menolak tanggal yang tidak ada", () => {
    expect(isCalendarDate("2026-12-01")).toBe(true);
    expect(isCalendarDate("2026-02-30")).toBe(false);
    expect(isCalendarDate("1-12-2026")).toBe(false);
  });
});
