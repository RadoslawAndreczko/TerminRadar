import { describe, expect, it } from "vitest";

import {
  addDaysKey,
  diffDaysKey,
  isoWeekdayOfKey,
  toDateKey,
  toTimeKey,
  warsawLocalToDate,
  zonedParts,
} from "@/lib/utils/dates";

describe("strefa Europe/Warsaw", () => {
  it("czas zimowy: 9:40 w Warszawie = 8:40 UTC", () => {
    expect(warsawLocalToDate("2026-12-10", "09:40").toISOString()).toBe("2026-12-10T08:40:00.000Z");
  });

  it("czas letni: 9:40 w Warszawie = 7:40 UTC", () => {
    expect(warsawLocalToDate("2026-07-10", "09:40").toISOString()).toBe("2026-07-10T07:40:00.000Z");
  });

  it("dzień zmiany czasu (29.03.2026) liczy się poprawnie", () => {
    expect(warsawLocalToDate("2026-03-29", "10:00").toISOString()).toBe("2026-03-29T08:00:00.000Z");
    expect(warsawLocalToDate("2026-10-25", "10:00").toISOString()).toBe("2026-10-25T09:00:00.000Z");
  });

  it("termin tuż po północy w Warszawie należy do kolejnego dnia (choć w UTC to poprzedni)", () => {
    const d = new Date("2026-12-09T23:30:00Z"); // 00:30 10.12 w Warszawie
    expect(toDateKey(d)).toBe("2026-12-10");
    expect(toTimeKey(d)).toBe("00:30");
    expect(zonedParts(d).isoWeekday).toBe(4); // czwartek
  });

  it("operacje na datach kalendarzowych", () => {
    expect(addDaysKey("2026-12-30", 3)).toBe("2027-01-02");
    expect(diffDaysKey("2026-12-01", "2027-01-31")).toBe(61);
    expect(isoWeekdayOfKey("2026-12-07")).toBe(1); // poniedziałek
    expect(isoWeekdayOfKey("2026-12-13")).toBe(7); // niedziela
  });
});
