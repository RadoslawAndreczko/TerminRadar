import "server-only";

import { examTypesFor } from "@/lib/constants/exam";
import { notifyPendingSlots, type NotifySummary } from "@/lib/notifications/notify";
import { createAdminClient } from "@/lib/supabase/admin";
import { todayKey } from "@/lib/utils/dates";
import type { Monitor, TablesInsert } from "@/types/database";
import { slotMatchesMonitor } from "./match";
import { getSlotProvider } from "./providers";
import type { AvailableSlot, SlotQuery } from "./types";

export type CheckSummary = {
  provider: string;
  enabled: boolean;
  isTestData: boolean;
  monitorsChecked: number;
  slotsMatched: number;
  newSlots: number;
  queryErrors: number;
  notifications: NotifySummary;
};

type CheckOptions = {
  /** Sprawdź tylko te obserwacje (np. „Sprawdź teraz”) */
  monitorIds?: string[];
  /** Sprawdzaj także wstrzymane (tylko przy ręcznym sprawdzeniu) */
  includeInactive?: boolean;
  /** Ile obserwacji maksymalnie w jednym przebiegu (najdawniej sprawdzane pierwsze) */
  limit?: number;
};

/** Ile zapytań do źródła wykonujemy równolegle — nie przeciążamy portalu. */
const CONCURRENCY = 4;

/**
 * Jeden przebieg sprawdzania:
 * 1. pobiera aktywne obserwacje (z kluczem service role — omija RLS),
 * 2. odpytuje źródło raz na (ośrodek, kategoria, typ egzaminu) — wspólne dla wielu obserwacji,
 * 3. zapisuje pasujące terminy do found_slots (duplikaty pomija baza),
 * 4. wysyła powiadomienia o nowych terminach.
 */
export async function runSlotCheck(options: CheckOptions = {}): Promise<CheckSummary> {
  const admin = createAdminClient();
  const provider = getSlotProvider();
  const today = todayKey();

  let query = admin
    .from("monitors")
    .select("*")
    .gte("date_to", today)
    .order("last_checked_at", { ascending: true, nullsFirst: true })
    .limit(options.limit ?? 200);
  if (options.monitorIds?.length) query = query.in("id", options.monitorIds);
  if (!options.includeInactive) query = query.eq("is_active", true);

  const { data: monitors, error } = await query;
  if (error) throw new Error(`Nie udało się pobrać obserwacji: ${error.message}`);

  const summary: CheckSummary = {
    provider: provider.id,
    enabled: provider.isEnabled,
    isTestData: provider.isTestData,
    monitorsChecked: 0,
    slotsMatched: 0,
    newSlots: 0,
    queryErrors: 0,
    notifications: { usersNotified: 0, inApp: 0, emailsSent: 0, emailErrors: 0 },
  };

  if (!provider.isEnabled || !monitors?.length) return summary;

  // --- 1. Zapytania do źródła (zdeduplikowane) ---------------------------------
  const queries = buildQueries(monitors, today);
  const results = new Map<string, AvailableSlot[]>();
  await runWithConcurrency([...queries.entries()], CONCURRENCY, async ([key, slotQuery]) => {
    try {
      results.set(key, await provider.fetchSlots(slotQuery));
    } catch (err) {
      summary.queryErrors++;
      console.error(`[check-slots] Błąd źródła dla ${key}:`, err);
      results.set(key, []);
    }
  });

  // --- 2. Dopasowanie do obserwacji -------------------------------------------
  const now = new Date();
  const rows: TablesInsert<"found_slots">[] = [];
  for (const monitor of monitors) {
    for (const key of monitorQueryKeys(monitor)) {
      for (const slot of results.get(key) ?? []) {
        if (!slotMatchesMonitor(slot, monitor, now)) continue;
        rows.push({
          monitor_id: monitor.id,
          user_id: monitor.user_id,
          organization_id: slot.organizationId,
          organization_name: slot.organizationName,
          exam_type: slot.examType,
          exam_datetime: slot.examDatetime,
          category: slot.category,
          raw_data: slot.raw ?? { source: provider.id },
        });
      }
    }
  }
  summary.monitorsChecked = monitors.length;
  summary.slotsMatched = rows.length;

  // --- 3. Zapis — istniejące terminy pomija ograniczenie UNIQUE ---------------
  if (rows.length) {
    const { data: inserted, error: insertError } = await admin
      .from("found_slots")
      .upsert(rows, {
        onConflict: "monitor_id,organization_id,exam_type,exam_datetime",
        ignoreDuplicates: true,
      })
      .select("id");
    if (insertError) throw new Error(`Nie udało się zapisać terminów: ${insertError.message}`);
    summary.newSlots = inserted?.length ?? 0;
  }

  const { error: touchError } = await admin
    .from("monitors")
    .update({ last_checked_at: now.toISOString() })
    .in(
      "id",
      monitors.map((m) => m.id),
    );
  if (touchError) console.error("[check-slots] Nie udało się zapisać last_checked_at:", touchError);

  // --- 4. Powiadomienia (obejmują też terminy, których nie udało się wcześniej wysłać)
  summary.notifications = await notifyPendingSlots(admin, { monitorIds: options.monitorIds });

  return summary;
}

// -----------------------------------------------------------------------------

type MonitorForQuery = Pick<Monitor, "organization_ids" | "category" | "exam_type" | "date_from" | "date_to">;

function queryKey(organizationId: number, category: string, examType: string) {
  return `${organizationId}|${category}|${examType}`;
}

function monitorQueryKeys(monitor: MonitorForQuery) {
  return monitor.organization_ids.flatMap((orgId) =>
    examTypesFor(monitor.exam_type).map((type) => queryKey(orgId, monitor.category, type)),
  );
}

/** Jedno zapytanie na (ośrodek, kategoria, typ) z zakresem dat obejmującym wszystkie obserwacje. */
function buildQueries(monitors: MonitorForQuery[], today: string) {
  const queries = new Map<string, SlotQuery>();
  for (const monitor of monitors) {
    const from = monitor.date_from > today ? monitor.date_from : today;
    for (const organizationId of monitor.organization_ids) {
      for (const examType of examTypesFor(monitor.exam_type)) {
        const key = queryKey(organizationId, monitor.category, examType);
        const existing = queries.get(key);
        queries.set(key, {
          organizationId,
          category: monitor.category,
          examType,
          dateFrom: existing && existing.dateFrom < from ? existing.dateFrom : from,
          dateTo: existing && existing.dateTo > monitor.date_to ? existing.dateTo : monitor.date_to,
        });
      }
    }
  }
  return queries;
}

async function runWithConcurrency<T>(items: T[], limit: number, worker: (item: T) => Promise<void>) {
  let index = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const item = items[index++];
      await worker(item);
    }
  });
  await Promise.all(runners);
}
