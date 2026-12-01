/**
 * Daty i godziny zawsze liczymy w strefie Europe/Warsaw — tam odbywają się
 * egzaminy, niezależnie od strefy serwera (Vercel działa w UTC).
 */
export const APP_TIME_ZONE = "Europe/Warsaw";

type ZonedParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  /** ISO: 1 = poniedziałek … 7 = niedziela */
  isoWeekday: number;
};

const partsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  weekday: "short",
  hourCycle: "h23",
});

const WEEKDAY_INDEX: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

/** Składowe daty w strefie Europe/Warsaw. */
export function zonedParts(date: Date): ZonedParts {
  const map: Record<string, string> = {};
  for (const part of partsFormatter.formatToParts(date)) map[part.type] = part.value;
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour),
    minute: Number(map.minute),
    second: Number(map.second),
    isoWeekday: WEEKDAY_INDEX[map.weekday] ?? 1,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "YYYY-MM-DD" dla daty w Warszawie. */
export function toDateKey(date: Date): string {
  const p = zonedParts(date);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** "HH:MM" dla godziny w Warszawie. */
export function toTimeKey(date: Date): string {
  const p = zonedParts(date);
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

/** Dzisiejsza data w Warszawie jako "YYYY-MM-DD". */
export function todayKey(now = new Date()): string {
  return toDateKey(now);
}

/** Dodaje dni do daty "YYYY-MM-DD" (kalendarzowo, bez wpływu stref). */
export function addDaysKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/** Liczba dni między datami "YYYY-MM-DD". */
export function diffDaysKey(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

/** ISO dzień tygodnia dla daty "YYYY-MM-DD". */
export function isoWeekdayOfKey(dateKey: string): number {
  const day = new Date(`${dateKey}T12:00:00Z`).getUTCDay(); // 0 = niedziela
  return day === 0 ? 7 : day;
}

/**
 * Zamienia lokalny czas warszawski ("YYYY-MM-DD", "HH:MM") na moment w czasie (Date).
 * Uwzględnia czas letni/zimowy.
 */
export function warsawLocalToDate(dateKey: string, time: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const asIfUtc = Date.UTC(y, m - 1, d, hh, mm);
  // Przesunięcie strefy w tym momencie (dwa przybliżenia wystarczą także przy zmianie czasu)
  let guess = asIfUtc;
  for (let i = 0; i < 2; i++) {
    const p = zonedParts(new Date(guess));
    const zonedAsUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    guess = asIfUtc - (zonedAsUtc - guess);
  }
  return new Date(guess);
}

/** "HH:MM:SS" z bazy → "HH:MM" */
export function trimSeconds(time: string | null | undefined): string | null {
  return time ? time.slice(0, 5) : null;
}
