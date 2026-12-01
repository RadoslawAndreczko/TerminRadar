"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { actionError, type ActionResult } from "@/lib/action-result";
import { MANUAL_CHECK_COOLDOWN_SECONDS, MAX_MONITORS_PER_USER } from "@/lib/constants/exam";
import { monitorValuesToRow } from "@/lib/monitors/mapper";
import { runSlotCheck } from "@/lib/slots/check";
import { createClient } from "@/lib/supabase/server";
import { plural } from "@/lib/utils/format";
import { monitorFormSchema, type MonitorFormValues } from "@/lib/validations/monitor";

/**
 * Akcje obserwacji. Zapis/odczyt idzie przez klienta użytkownika,
 * więc RLS gwarantuje, że nikt nie zmieni cudzej obserwacji.
 */

const INVALID_FORM = "Popraw zaznaczone pola.";
const NOT_FOUND = "Nie znaleziono tej obserwacji. Mogła zostać usunięta.";
const idSchema = z.uuid();

function revalidateMonitorViews() {
  revalidatePath("/", "layout");
}

async function getSessionUserId() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return { supabase, userId: data?.claims?.sub ?? null };
}

// --- Tworzenie ------------------------------------------------------------------
export async function createMonitor(values: MonitorFormValues): Promise<ActionResult<{ id: string }>> {
  const parsed = monitorFormSchema.safeParse(values);
  if (!parsed.success) return actionError(INVALID_FORM, z.flattenError(parsed.error).fieldErrors);

  const { supabase, userId } = await getSessionUserId();
  if (!userId) return actionError("Sesja wygasła. Zaloguj się ponownie.");

  const { count } = await supabase.from("monitors").select("id", { count: "exact", head: true });
  if ((count ?? 0) >= MAX_MONITORS_PER_USER) {
    return actionError(
      `Masz już ${plural(MAX_MONITORS_PER_USER, "obserwację", "obserwacje", "obserwacji")} — to limit. Usuń nieaktualną, żeby dodać nową.`,
    );
  }

  const { data, error } = await supabase
    .from("monitors")
    .insert({ ...monitorValuesToRow(parsed.data), user_id: userId })
    .select("id")
    .single();
  if (error || !data) {
    console.error("[monitors] insert", error);
    return actionError("Nie udało się zapisać obserwacji. Spróbuj ponownie.");
  }

  revalidateMonitorViews();
  return { ok: true, data: { id: data.id } };
}

// --- Edycja ---------------------------------------------------------------------
export async function updateMonitor(id: string, values: MonitorFormValues): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return actionError(NOT_FOUND);
  const parsed = monitorFormSchema.safeParse(values);
  if (!parsed.success) return actionError(INVALID_FORM, z.flattenError(parsed.error).fieldErrors);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("monitors")
    .update(monitorValuesToRow(parsed.data))
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) {
    console.error("[monitors] update", error);
    return actionError("Nie udało się zapisać zmian. Spróbuj ponownie.");
  }
  if (!data) return actionError(NOT_FOUND);

  revalidateMonitorViews();
  return { ok: true };
}

// --- Pauza / wznowienie --------------------------------------------------------
export async function setMonitorActive(id: string, isActive: boolean): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return actionError(NOT_FOUND);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("monitors")
    .update({ is_active: isActive })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return actionError("Nie udało się zmienić statusu. Spróbuj ponownie.");
  if (!data) return actionError(NOT_FOUND);

  revalidateMonitorViews();
  return { ok: true, message: isActive ? "Obserwacja wznowiona" : "Obserwacja wstrzymana" };
}

// --- Usuwanie ------------------------------------------------------------------
export async function deleteMonitor(id: string): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return actionError(NOT_FOUND);

  const supabase = await createClient();
  const { data, error } = await supabase.from("monitors").delete().eq("id", id).select("id");
  if (error) return actionError("Nie udało się usunąć obserwacji. Spróbuj ponownie.");
  if (!data?.length) return actionError(NOT_FOUND);

  revalidateMonitorViews();
  return { ok: true, message: "Obserwacja usunięta" };
}

// --- Sprawdź teraz -------------------------------------------------------------
export async function checkMonitorNow(
  id: string,
): Promise<ActionResult<{ newSlots: number; isTestData: boolean }>> {
  if (!idSchema.safeParse(id).success) return actionError(NOT_FOUND);

  // Własność sprawdzamy klientem użytkownika (RLS) — dopiero potem uruchamiamy
  // sprawdzenie kluczem serwisowym, i tylko dla tej jednej obserwacji.
  const supabase = await createClient();
  const { data: monitor } = await supabase
    .from("monitors")
    .select("id, last_checked_at, date_to")
    .eq("id", id)
    .maybeSingle();
  if (!monitor) return actionError(NOT_FOUND);

  if (monitor.last_checked_at) {
    const elapsed = (Date.now() - new Date(monitor.last_checked_at).getTime()) / 1000;
    if (elapsed < MANUAL_CHECK_COOLDOWN_SECONDS) {
      const wait = Math.ceil(MANUAL_CHECK_COOLDOWN_SECONDS - elapsed);
      return actionError(`Ta obserwacja była przed chwilą sprawdzana. Spróbuj za ${plural(wait, "sekundę", "sekundy", "sekund")}.`);
    }
  }

  try {
    const summary = await runSlotCheck({ monitorIds: [id], includeInactive: true });
    if (!summary.enabled) {
      return actionError("Sprawdzanie terminów nie jest jeszcze włączone. Spróbuj później.");
    }
    if (summary.monitorsChecked === 0) {
      return actionError("Zakres dat tej obserwacji już minął. Zmień daty, żeby szukać dalej.");
    }

    revalidateMonitorViews();
    const message =
      summary.newSlots > 0
        ? `Znaleziono ${plural(summary.newSlots, "nowy termin", "nowe terminy", "nowych terminów")}`
        : "Brak nowych terminów. Sprawdzimy ponownie automatycznie.";
    return { ok: true, message, data: { newSlots: summary.newSlots, isTestData: summary.isTestData } };
  } catch (err) {
    console.error("[monitors] check now", err);
    return actionError("Sprawdzanie nie powiodło się. Spróbuj ponownie za chwilę.");
  }
}
