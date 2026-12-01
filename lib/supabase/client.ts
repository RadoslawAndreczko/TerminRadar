import { createBrowserClient } from "@supabase/ssr";

import type { Database } from "@/types/database";
import { getSupabasePublicEnv } from "./env";

/**
 * Klient Supabase dla komponentów klienckich ("use client").
 * Używa wyłącznie klucza anon — uprawnienia egzekwuje RLS w bazie.
 */
export function createClient() {
  const { url, anonKey } = getSupabasePublicEnv();
  return createBrowserClient<Database>(url, anonKey);
}
