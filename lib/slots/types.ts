import type { ExamType, Json } from "@/types/database";

/** Wolny termin zwrócony przez źródło danych (niezależnie od obserwacji). */
export type AvailableSlot = {
  organizationId: number;
  organizationName: string;
  examType: ExamType;
  category: string;
  /** Moment egzaminu (ISO 8601, z przesunięciem strefy) */
  examDatetime: string;
  /** Surowa odpowiedź źródła — trafia do found_slots.raw_data */
  raw?: Json;
};

/** Zapytanie do źródła: jeden ośrodek, jedna kategoria, jeden typ egzaminu, zakres dat. */
export type SlotQuery = {
  organizationId: number;
  category: string;
  examType: ExamType;
  dateFrom: string; // YYYY-MM-DD
  dateTo: string; // YYYY-MM-DD
};

/**
 * Źródło wolnych terminów. Żeby podłączyć prawdziwy portal, wystarczy
 * napisać nową implementację tego interfejsu (lib/slots/providers/)
 * i zarejestrować ją w getSlotProvider().
 */
export interface SlotProvider {
  /** Identyfikator zapisywany w raw_data.source */
  readonly id: string;
  /** Czy źródło faktycznie dostarcza terminy (false = sprawdzanie wyłączone) */
  readonly isEnabled: boolean;
  /** Czy terminy są przykładowe (tryb testowy) */
  readonly isTestData: boolean;
  fetchSlots(query: SlotQuery): Promise<AvailableSlot[]>;
}
