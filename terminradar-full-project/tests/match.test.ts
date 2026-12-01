import { describe, expect, it } from "vitest";

import { slotMatchesMonitor } from "@/lib/slots/match";
import type { AvailableSlot } from "@/lib/slots/types";
import { warsawLocalToDate } from "@/lib/utils/dates";

const NOW = new Date("2026-12-01T10:00:00Z");

const monitor = {
  organization_ids: [18, 21],
  category: "B",
  exam_type: "practice" as const,
  date_from: "2026-12-01",
  date_to: "2026-12-31",
  preferred_weekdays: [] as number[],
  preferred_hours_from: null as string | null,
  preferred_hours_to: null as string | null,
};

function slot(date: string, time: string, overrides: Partial<AvailableSlot> = {}): AvailableSlot {
  return {
    organizationId: 18,
    organizationName: "MORD Kraków",
    examType: "practice",
    category: "B",
    examDatetime: warsawLocalToDate(date, time).toISOString(),
    ...overrides,
  };
}

describe("slotMatchesMonitor", () => {
  it("pasuje, gdy wszystko się zgadza", () => {
    expect(slotMatchesMonitor(slot("2026-12-10", "09:40"), monitor, NOW)).toBe(true);
  });

  it("odrzuca inny ośrodek, kategorię i typ egzaminu", () => {
    expect(slotMatchesMonitor(slot("2026-12-10", "09:40", { organizationId: 1 }), monitor, NOW)).toBe(false);
    expect(slotMatchesMonitor(slot("2026-12-10", "09:40", { category: "A" }), monitor, NOW)).toBe(false);
    expect(slotMatchesMonitor(slot("2026-12-10", "09:40", { examType: "theory" }), monitor, NOW)).toBe(false);
  });

  it("typ 'both' przyjmuje teorię i praktykę", () => {
    const both = { ...monitor, exam_type: "both" as const };
    expect(slotMatchesMonitor(slot("2026-12-10", "09:40", { examType: "theory" }), both, NOW)).toBe(true);
    expect(slotMatchesMonitor(slot("2026-12-10", "09:40", { examType: "practice" }), both, NOW)).toBe(true);
  });

  it("pilnuje zakresu dat włącznie z krańcami (wg czasu warszawskiego)", () => {
    expect(slotMatchesMonitor(slot("2026-12-31", "15:00"), monitor, NOW)).toBe(true);
    expect(slotMatchesMonitor(slot("2027-01-01", "00:20"), monitor, NOW)).toBe(false);
    // 31.12 23:30 UTC = 1.01 00:30 w Warszawie → poza zakresem
    expect(
      slotMatchesMonitor({ ...slot("2026-12-10", "09:00"), examDatetime: "2026-12-31T23:30:00Z" }, monitor, NOW),
    ).toBe(false);
  });

  it("odrzuca terminy z przeszłości", () => {
    expect(slotMatchesMonitor(slot("2026-12-01", "08:00"), monitor, NOW)).toBe(false); // 07:00 UTC < NOW
  });

  it("filtruje po dniach tygodnia", () => {
    const workdays = { ...monitor, preferred_weekdays: [1, 2, 3, 4, 5] };
    expect(slotMatchesMonitor(slot("2026-12-11", "09:00"), workdays, NOW)).toBe(true); // piątek
    expect(slotMatchesMonitor(slot("2026-12-12", "09:00"), workdays, NOW)).toBe(false); // sobota
  });

  it("filtruje po godzinach (włącznie z krańcami)", () => {
    const morning = { ...monitor, preferred_hours_from: "08:00:00", preferred_hours_to: "12:00:00" };
    expect(slotMatchesMonitor(slot("2026-12-10", "08:00"), morning, NOW)).toBe(true);
    expect(slotMatchesMonitor(slot("2026-12-10", "12:00"), morning, NOW)).toBe(true);
    expect(slotMatchesMonitor(slot("2026-12-10", "12:20"), morning, NOW)).toBe(false);
    expect(slotMatchesMonitor(slot("2026-12-10", "07:40"), morning, NOW)).toBe(false);
  });
});
