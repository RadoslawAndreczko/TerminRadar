"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";

/** Usuwa termin z historii użytkownika (RLS: tylko własne). */
export async function deleteFoundSlot(id: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Nie znaleziono terminu." };

  const supabase = await createClient();
  const { data, error } = await supabase.from("found_slots").delete().eq("id", id).select("id");
  if (error) return { ok: false, error: "Nie udało się usunąć terminu. Spróbuj ponownie." };
  if (!data?.length) return { ok: false, error: "Nie znaleziono terminu." };

  revalidatePath("/", "layout");
  return { ok: true, message: "Termin usunięty z historii" };
}
