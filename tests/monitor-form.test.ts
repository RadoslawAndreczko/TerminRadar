import { describe, expect, it } from "vitest";

import { defaultMonitorValues, monitorRowToValues, monitorValuesToRow } from "@/lib/monitors/mapper";
import { addDaysKey, todayKey } from "@/lib/utils/dates";
import { monitorFormSchema, suggestMonitorName } from "@/lib/validations/monitor";

const valid = () => ({ ...defaultMonitorValues(), organizationIds: [18] });

function errorsOf(values: unknown) {
  const result = monitorFormSchema.safeParse(values);
  return result.success ? {} : Object.fromEntries(result.error.issues.map((i) => [i.path.join("."), i.message]));
}

describe("walidacja formularza obserwacji", () => {
  it("domyślne wartości z wybranym ośrodkiem są poprawne", () => {
    expect(monitorFormSchema.safeParse(valid()).success).toBe(true);
  });

  it("wymaga ośrodka i odrzuca nieznane ID", () => {
    expect(errorsOf({ ...valid(), organizationIds: [] }).organizationIds).toMatch(/co najmniej jeden/);
    expect(errorsOf({ ...valid(), organizationIds: [999] }).organizationIds).toMatch(/nieznany/);
  });

  it("sprawdza zakres dat", () => {
    const today = todayKey();
    expect(errorsOf({ ...valid(), dateFrom: addDaysKey(today, 5), dateTo: today }).dateTo).toMatch(/wcześniejsza/);
    expect(errorsOf({ ...valid(), dateFrom: "2020-01-01", dateTo: "2020-01-05" }).dateTo).toMatch(/minął/);
    expect(errorsOf({ ...valid(), dateTo: addDaysKey(today, 400) }).dateTo).toMatch(/rok/);
  });

  it("sprawdza godziny, gdy nie wybrano 'dowolna godzina'", () => {
    expect(errorsOf({ ...valid(), anyTime: false, hoursFrom: "12:00", hoursTo: "08:00" }).hoursTo).toMatch(/późniejsza/);
    expect(errorsOf({ ...valid(), anyTime: false, hoursFrom: "", hoursTo: "08:00" }).hoursFrom).toBeDefined();
    expect(monitorFormSchema.safeParse({ ...valid(), anyTime: false, hoursFrom: "08:00", hoursTo: "12:00" }).success).toBe(true);
  });

  it("odrzuca nieznaną kategorię", () => {
    expect(errorsOf({ ...valid(), category: "Z" }).category).toBeDefined();
  });
});

describe("mapowanie formularz ↔ baza", () => {
  it("pusta nazwa → nazwa z podpowiedzi; 7 dni → brak ograniczenia; dowolna godzina → null", () => {
    const row = monitorValuesToRow({
      ...valid(),
      organizationIds: [21, 18, 21],
      weekdays: [7, 1, 2, 3, 4, 5, 6],
    });
    expect(row.name).toBe("Praktyka B — WORD Warszawa +1");
    expect(row.organization_ids).toEqual([18, 21]);
    expect(row.preferred_weekdays).toEqual([]);
    expect(row.preferred_hours_from).toBeNull();
  });

  it("wiersz z bazy wraca do formularza", () => {
    const values = monitorRowToValues({
      id: "x",
      user_id: "u",
      name: "Test",
      organization_ids: [18],
      category: "B",
      exam_type: "both",
      date_from: "2026-12-01",
      date_to: "2026-12-31",
      preferred_weekdays: [1, 3],
      preferred_hours_from: "08:00:00",
      preferred_hours_to: "12:30:00",
      is_active: false,
      last_checked_at: null,
      created_at: "",
      updated_at: "",
    });
    expect(values).toMatchObject({ anyTime: false, hoursFrom: "08:00", hoursTo: "12:30", isActive: false, weekdays: [1, 3] });
  });

  it("podpowiedź nazwy", () => {
    expect(suggestMonitorName({ examType: "theory", category: "A", organizationIds: [43] })).toBe("Teoria A — WORD Poznań");
  });
});
