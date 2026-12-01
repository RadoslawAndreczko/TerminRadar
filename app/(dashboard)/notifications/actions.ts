"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";

/**
 * Akcje powiadomień w aplikacji. Działają na kliencie użytkownika —
 * RLS + uprawnienie kolumnowe pozwalają zmienić wyłącznie is_read
 * we własnych powiadomieniach.
 */

export async function markNotificationRead(id: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Nieprawidłowe powiadomienie." };

  const supabase = await createClient();
  const { error } = await supabase.from("notifications").update({ is_read: true }).eq("id", id);
  if (error) return { ok: false, error: "Nie udało się oznaczyć powiadomienia." };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function markAllNotificationsRead(): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("type", "in_app")
    .eq("is_read", false);
  if (error) return { ok: false, error: "Nie udało się oznaczyć powiadomień." };

  revalidatePath("/", "layout");
  return { ok: true };
}
