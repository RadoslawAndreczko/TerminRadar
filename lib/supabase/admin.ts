import "server-only";

import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";
import { getSupabasePublicEnv } from "./env";

/**
 * Klient z kluczem service_role — OMIJA RLS.
 *
 * Tylko do zadań systemowych po stronie serwera (worker sprawdzający terminy,
 * zapis found_slots i notifications). Import "server-only" sprawia, że build
 * się nie powiedzie, jeśli ten plik trafi do kodu przeglądarki.
 *
 * Zanim użyjesz go w imieniu użytkownika, zawsze sprawdź, czy dane należą
 * do tego użytkownika.
 */
export function createAdminClient() {
  const { url } = getSupabasePublicEnv();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceRoleKey) {
    throw new Error("Brak SUPABASE_SERVICE_ROLE_KEY w zmiennych środowiskowych serwera.");
  }

  return createClient<Database>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
