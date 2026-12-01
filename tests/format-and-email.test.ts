import { describe, expect, it } from "vitest";

import { newSlotsEmail } from "@/lib/email/templates/new-slots";
import { formatExamDateTime, formatHours, formatWeekdays, plural } from "@/lib/utils/format";

describe("polska odmiana liczebników", () => {
  it.each([
    [1, "1 termin"],
    [2, "2 terminy"],
    [4, "4 terminy"],
    [5, "5 terminów"],
    [12, "12 terminów"],
    [14, "14 terminów"],
    [22, "22 terminy"],
    [25, "25 terminów"],
    [112, "112 terminów"],
    [0, "0 terminów"],
  ])("%i → %s", (n, expected) => {
    expect(plural(n, "termin", "terminy", "terminów")).toBe(expected);
  });
});

describe("formatowanie", () => {
  it("dni tygodnia i godziny", () => {
    expect(formatWeekdays([])).toBe("dowolny dzień");
    expect(formatWeekdays([1, 2, 3, 4, 5])).toBe("dni robocze");
    expect(formatWeekdays([6, 7])).toBe("weekend");
    expect(formatWeekdays([3, 1])).toBe("pn, śr");
    expect(formatHours(null, null)).toBe("dowolna godzina");
    expect(formatHours("08:00:00", "12:00:00")).toBe("08:00–12:00");
  });

  it("data egzaminu w czasie warszawskim", () => {
    expect(formatExamDateTime("2026-12-10T08:40:00Z")).toMatch(/10 grudnia 2026, 09:40/);
  });
});

describe("e-mail o nowych terminach", () => {
  const base = {
    organizationName: "MORD Kraków",
    examType: "practice" as const,
    category: "B",
    examDatetime: "2026-12-10T08:40:00Z",
    monitorName: "Praktyka B",
    isTestData: false,
  };

  it("temat dla jednego terminu i dla wielu", () => {
    expect(newSlotsEmail({ name: "Jan Kowalski", slots: [base], siteUrl: "https://x.pl" }).subject).toBe(
      "Wolny termin: praktyka B, MORD Kraków",
    );
    expect(newSlotsEmail({ name: null, slots: [base, base, base], siteUrl: "https://x.pl" }).subject).toMatch(/3 terminy/);
  });

  it("escapuje HTML z danych (np. nazwy obserwacji)", () => {
    const { html, text } = newSlotsEmail({
      name: "Jan",
      slots: [{ ...base, monitorName: '<script>alert("x")</script>' }],
      siteUrl: "https://x.pl",
    });
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(text).toContain("Cześć Jan,");
  });

  it("oznacza terminy testowe", () => {
    const { html } = newSlotsEmail({ name: null, slots: [{ ...base, isTestData: true }], siteUrl: "https://x.pl" });
    expect(html).toMatch(/terminy testowe/);
  });
});
