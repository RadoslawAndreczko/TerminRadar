import { examTypesFor } from "@/lib/constants/exam";
import { toDateKey, toTimeKey, trimSeconds, zonedParts } from "@/lib/utils/dates";
import type { Monitor } from "@/types/database";
import type { AvailableSlot } from "./types";

type MonitorCriteria = Pick<
  Monitor,
  | "organization_ids"
  | "category"
  | "exam_type"
  | "date_from"
  | "date_to"
  | "preferred_weekdays"
  | "preferred_hours_from"
  | "preferred_hours_to"
>;

/**
 * Czy termin pasuje do obserwacji. Data, dzień tygodnia i godzina są
 * liczone w strefie Europe/Warsaw (czas lokalny ośrodka).
 */
export function slotMatchesMonitor(slot: AvailableSlot, monitor: MonitorCriteria, now = new Date()): boolean {
  const when = new Date(slot.examDatetime);
  if (Number.isNaN(when.getTime()) || when <= now) return false;

  if (!monitor.organization_ids.includes(slot.organizationId)) return false;
  if (slot.category !== monitor.category) return false;
  if (!examTypesFor(monitor.exam_type).includes(slot.examType)) return false;

  const dateKey = toDateKey(when);
  if (dateKey < monitor.date_from || dateKey > monitor.date_to) return false;

  if (monitor.preferred_weekdays.length > 0) {
    if (!monitor.preferred_weekdays.includes(zonedParts(when).isoWeekday)) return false;
  }

  const from = trimSeconds(monitor.preferred_hours_from);
  const to = trimSeconds(monitor.preferred_hours_to);
  if (from && to) {
    const time = toTimeKey(when);
    if (time < from || time > to) return false;
  }

  return true;
}
