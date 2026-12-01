import { describe, expect, it } from "vitest";

import { MockSlotProvider } from "@/lib/slots/providers/mock";
import { addDaysKey, isoWeekdayOfKey, toDateKey, todayKey } from "@/lib/utils/dates";

describe("MockSlotProvider (tryb testowy)", () => {
  const provider = new MockSlotProvider();
  const from = todayKey();
  const to = addDaysKey(from, 60);

  it("zwraca terminy w zakresie, w przyszłości i w dni robocze", async () => {
    const all = (
      await Promise.all(
        [1, 5, 18, 21, 37, 43].flatMap((organizationId) =>
          (["theory", "practice"] as const).map((examType) =>
            provider.fetchSlots({ organizationId, category: "B", examType, dateFrom: from, dateTo: to }),
          ),
        ),
      )
    ).flat();

    expect(all.length).toBeGreaterThan(0);
    for (const slot of all) {
      const key = toDateKey(new Date(slot.examDatetime));
      expect(key >= from && key <= to).toBe(true);
      expect(new Date(slot.examDatetime).getTime()).toBeGreaterThan(Date.now());
      expect(isoWeekdayOfKey(key)).toBeLessThan(6);
      expect(slot.raw).toMatchObject({ source: "mock" });
    }
  });

  it("jest powtarzalny w obrębie godziny (brak duplikatów przy ponownym sprawdzeniu)", async () => {
    const query = { organizationId: 21, category: "B", examType: "practice" as const, dateFrom: from, dateTo: to };
    const a = await provider.fetchSlots(query);
    const b = await provider.fetchSlots(query);
    expect(b.map((s) => s.examDatetime)).toEqual(a.map((s) => s.examDatetime));
  });

  it("nic nie zwraca dla zakresu z przeszłości", async () => {
    const slots = await provider.fetchSlots({
      organizationId: 21,
      category: "B",
      examType: "practice",
      dateFrom: "2020-01-01",
      dateTo: "2020-02-01",
    });
    expect(slots).toEqual([]);
  });
});
