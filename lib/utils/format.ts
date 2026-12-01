import { APP_TIME_ZONE, isoWeekdayOfKey } from "./dates";

/**
 * Formatowanie po polsku. Wszystko w strefie Europe/Warsaw, żeby serwer (UTC)
 * i przeglądarka pokazywały to samo.
 */

const examDateFormatter = new Intl.DateTimeFormat("pl-PL", {
  timeZone: APP_TIME_ZONE,
  weekday: "short",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const examTimeFormatter = new Intl.DateTimeFormat("pl-PL", {
  timeZone: APP_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
});
const dateTimeFormatter = new Intl.DateTimeFormat("pl-PL", {
  timeZone: APP_TIME_ZONE,
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});
const shortDateFormatter = new Intl.DateTimeFormat("pl-PL", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** "czw., 11 grudnia 2026" */
export function formatExamDate(iso: string) {
  return examDateFormatter.format(new Date(iso));
}

/** "09:40" */
export function formatExamTime(iso: string) {
  return examTimeFormatter.format(new Date(iso));
}

/** "czw., 11 grudnia 2026, 09:40" */
export function formatExamDateTime(iso: string) {
  return `${formatExamDate(iso)}, ${formatExamTime(iso)}`;
}

/** "11 gru, 14:05" — znacznik czasu zdarzenia */
export function formatTimestamp(iso: string) {
  return dateTimeFormatter.format(new Date(iso));
}

/** Data "YYYY-MM-DD" → "11 gru 2026" */
export function formatDateKey(dateKey: string) {
  return shortDateFormatter.format(new Date(`${dateKey}T00:00:00Z`));
}

/** Zakres dat "1 gru 2026 – 31 sty 2027" */
export function formatDateRange(from: string, to: string) {
  return from === to ? formatDateKey(from) : `${formatDateKey(from)} – ${formatDateKey(to)}`;
}

const relativeFormatter = new Intl.RelativeTimeFormat("pl-PL", { numeric: "auto" });

/** "5 minut temu", "wczoraj", "za 2 dni" */
export function formatRelative(iso: string, now = new Date()) {
  const diffSeconds = Math.round((new Date(iso).getTime() - now.getTime()) / 1000);
  const abs = Math.abs(diffSeconds);
  if (abs < 45) return "przed chwilą";
  if (abs < 3600) return relativeFormatter.format(Math.round(diffSeconds / 60), "minute");
  if (abs < 86_400) return relativeFormatter.format(Math.round(diffSeconds / 3600), "hour");
  if (abs < 30 * 86_400) return relativeFormatter.format(Math.round(diffSeconds / 86_400), "day");
  return formatTimestamp(iso);
}

/**
 * Polska odmiana liczebników: plural(2, "termin", "terminy", "terminów") → "2 terminy"
 */
export function plural(n: number, one: string, few: string, many: string) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  let word = many;
  if (n === 1) word = one;
  else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) word = few;
  return `${n} ${word}`;
}

/** Dni tygodnia: [1,2,3,4,5] → "dni robocze", [] → "dowolny dzień" */
export function formatWeekdays(days: number[]) {
  if (!days.length || days.length === 7) return "dowolny dzień";
  const sorted = [...days].sort();
  if (sorted.join(",") === "1,2,3,4,5") return "dni robocze";
  if (sorted.join(",") === "6,7") return "weekend";
  const names = ["", "pn", "wt", "śr", "cz", "pt", "sb", "nd"];
  return sorted.map((d) => names[d]).join(", ");
}

/** Przedział godzin "08:00–12:00" albo "dowolna godzina" */
export function formatHours(from: string | null, to: string | null) {
  if (!from || !to) return "dowolna godzina";
  return `${from.slice(0, 5)}–${to.slice(0, 5)}`;
}

export { isoWeekdayOfKey };
