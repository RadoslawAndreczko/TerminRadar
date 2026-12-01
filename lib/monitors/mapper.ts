import type { Monitor, TablesInsert } from "@/types/database";
import { addDaysKey, todayKey, trimSeconds } from "@/lib/utils/dates";
import { suggestMonitorName, type MonitorFormValues } from "@/lib/validations/monitor";

/** Wartości formularza → kolumny tabeli monitors (bez user_id — ustawia go baza). */
export function monitorValuesToRow(values: MonitorFormValues) {
  // Kolejność wyboru (do nazwy — pierwszy wybrany ośrodek jest „główny”)
  const inSelectionOrder = [...new Set(values.organizationIds)];
  const organizationIds = [...inSelectionOrder].sort((a, b) => a - b);
  const weekdays = [...new Set(values.weekdays)].sort((a, b) => a - b);

  return {
    name: values.name.trim() || suggestMonitorName({ ...values, organizationIds: inSelectionOrder }),
    organization_ids: organizationIds,
    category: values.category,
    exam_type: values.examType,
    date_from: values.dateFrom,
    date_to: values.dateTo,
    // Wszystkie 7 dni = brak ograniczenia
    preferred_weekdays: weekdays.length === 7 ? [] : weekdays,
    preferred_hours_from: values.anyTime ? null : values.hoursFrom,
    preferred_hours_to: values.anyTime ? null : values.hoursTo,
    is_active: values.isActive,
  } satisfies Omit<TablesInsert<"monitors">, "user_id">;
}

/** Wiersz z bazy → wartości formularza edycji. */
export function monitorRowToValues(monitor: Monitor): MonitorFormValues {
  const from = trimSeconds(monitor.preferred_hours_from);
  const to = trimSeconds(monitor.preferred_hours_to);
  return {
    name: monitor.name,
    organizationIds: monitor.organization_ids,
    category: monitor.category as MonitorFormValues["category"],
    examType: monitor.exam_type,
    dateFrom: monitor.date_from,
    dateTo: monitor.date_to,
    weekdays: monitor.preferred_weekdays,
    anyTime: !from || !to,
    hoursFrom: from ?? "08:00",
    hoursTo: to ?? "16:00",
    isActive: monitor.is_active,
  };
}

/** Domyślne wartości nowej obserwacji: praktyka B, najbliższe 30 dni. */
export function defaultMonitorValues(): MonitorFormValues {
  const today = todayKey();
  return {
    name: "",
    organizationIds: [],
    category: "B",
    examType: "practice",
    dateFrom: today,
    dateTo: addDaysKey(today, 30),
    weekdays: [],
    anyTime: true,
    hoursFrom: "08:00",
    hoursTo: "16:00",
    isActive: true,
  };
}
