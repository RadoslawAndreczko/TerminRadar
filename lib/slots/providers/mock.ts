import { wordCenterName } from "@/lib/data/word-centers";
import { addDaysKey, diffDaysKey, isoWeekdayOfKey, todayKey, warsawLocalToDate } from "@/lib/utils/dates";
import type { AvailableSlot, SlotProvider, SlotQuery } from "../types";

/**
 * Źródło TESTOWE — generuje przykładowe terminy, żeby można było sprawdzić
 * cały przepływ (zapis, powiadomienia, e-mail) bez dostępu do portalu.
 *
 * Wyniki są powtarzalne w obrębie godziny (to samo ziarno), więc ponowne
 * „Sprawdź teraz” nie tworzy duplikatów, a co godzinę mogą pojawić się nowe.
 * Każdy termin ma raw_data.source = "mock" i w UI jest oznaczony jako testowy.
 */
export class MockSlotProvider implements SlotProvider {
  readonly id = "mock";
  readonly isEnabled = true;
  readonly isTestData = true;

  async fetchSlots(query: SlotQuery): Promise<AvailableSlot[]> {
    const today = todayKey();
    const from = query.dateFrom > today ? query.dateFrom : today;
    if (query.dateTo < from) return [];

    const hourBucket = new Date().toISOString().slice(0, 13); // zmienia się co godzinę
    const random = seededRandom(`${hourBucket}|${query.organizationId}|${query.category}|${query.examType}`);

    const span = diffDaysKey(from, query.dateTo);
    const count = Math.floor(random() * 4); // 0–3 terminy na zapytanie
    const slots: AvailableSlot[] = [];

    for (let i = 0; i < count; i++) {
      let dateKey = addDaysKey(from, Math.floor(random() * (span + 1)));
      // Egzaminy odbywają się głównie w dni robocze
      if (isoWeekdayOfKey(dateKey) >= 6) dateKey = addDaysKey(dateKey, isoWeekdayOfKey(dateKey) === 6 ? 2 : 1);
      if (dateKey > query.dateTo) continue;

      const hour = 7 + Math.floor(random() * 9); // 7:00–15:xx
      const minute = [0, 20, 40][Math.floor(random() * 3)];
      const time = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
      const examDatetime = warsawLocalToDate(dateKey, time).toISOString();

      // Nie zwracamy terminów, które już minęły
      if (new Date(examDatetime) <= new Date()) continue;

      slots.push({
        organizationId: query.organizationId,
        organizationName: wordCenterName(query.organizationId),
        examType: query.examType,
        category: query.category,
        examDatetime,
        raw: { source: this.id, generatedAt: new Date().toISOString(), places: 1 + Math.floor(random() * 3) },
      });
    }

    return slots;
  }
}

/** Prosty deterministyczny generator liczb (mulberry32 z ziarnem z tekstu). */
function seededRandom(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
