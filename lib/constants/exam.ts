import type { ExamType, ExamTypePreference } from "@/types/database";

/** Kategorie prawa jazdy (zgodne z CHECK w tabeli monitors). */
export const CATEGORIES = [
  { value: "B", label: "B", description: "samochód osobowy" },
  { value: "A", label: "A", description: "motocykl" },
  { value: "A1", label: "A1", description: "motocykl do 125 cm³" },
  { value: "A2", label: "A2", description: "motocykl do 35 kW" },
  { value: "AM", label: "AM", description: "motorower" },
  { value: "B1", label: "B1", description: "czterokołowiec" },
  { value: "BE", label: "B+E", description: "samochód z przyczepą" },
  { value: "C", label: "C", description: "samochód ciężarowy" },
  { value: "C1", label: "C1", description: "ciężarowy do 7,5 t" },
  { value: "CE", label: "C+E", description: "ciężarowy z przyczepą" },
  { value: "C1E", label: "C1+E", description: "C1 z przyczepą" },
  { value: "D", label: "D", description: "autobus" },
  { value: "D1", label: "D1", description: "autobus do 16 miejsc" },
  { value: "DE", label: "D+E", description: "autobus z przyczepą" },
  { value: "D1E", label: "D1+E", description: "D1 z przyczepą" },
  { value: "T", label: "T", description: "ciągnik rolniczy" },
] as const;

export type Category = (typeof CATEGORIES)[number]["value"];
export const CATEGORY_VALUES = CATEGORIES.map((c) => c.value) as [Category, ...Category[]];

export function categoryLabel(value: string) {
  return CATEGORIES.find((c) => c.value === value)?.label ?? value;
}

export const EXAM_TYPE_PREFERENCES: { value: ExamTypePreference; label: string; hint: string }[] = [
  { value: "practice", label: "Praktyka", hint: "egzamin na placu i w mieście" },
  { value: "theory", label: "Teoria", hint: "test na komputerze" },
  { value: "both", label: "Oba", hint: "teoria i praktyka" },
];

export const EXAM_TYPE_LABELS: Record<ExamType | ExamTypePreference, string> = {
  theory: "Teoria",
  practice: "Praktyka",
  both: "Teoria i praktyka",
};

/** Typy egzaminu, których szukamy dla danej preferencji. */
export function examTypesFor(preference: ExamTypePreference): ExamType[] {
  return preference === "both" ? ["theory", "practice"] : [preference];
}

/** Dni tygodnia wg ISO 8601: 1 = poniedziałek … 7 = niedziela. */
export const WEEKDAYS = [
  { value: 1, short: "Pn", long: "poniedziałek" },
  { value: 2, short: "Wt", long: "wtorek" },
  { value: 3, short: "Śr", long: "środa" },
  { value: 4, short: "Cz", long: "czwartek" },
  { value: 5, short: "Pt", long: "piątek" },
  { value: 6, short: "Sb", long: "sobota" },
  { value: 7, short: "Nd", long: "niedziela" },
] as const;

export const WORKDAYS = [1, 2, 3, 4, 5];

/** Limit obserwacji na konto (chroni system przed nadużyciami). */
export const MAX_MONITORS_PER_USER = 10;
/** Maksymalna liczba ośrodków w jednej obserwacji. */
export const MAX_CENTERS_PER_MONITOR = 20;
/** Maksymalna długość zakresu dat obserwacji (dni). */
export const MAX_RANGE_DAYS = 366;
/** Minimalny odstęp między ręcznymi sprawdzeniami jednej obserwacji (sekundy). */
export const MANUAL_CHECK_COOLDOWN_SECONDS = 30;

/** Adres oficjalnego portalu zapisów na egzaminy. */
export const BOOKING_PORTAL_URL = "https://info-kierowca.pl";
