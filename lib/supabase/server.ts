import "server-only";

import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

import type { Database } from "@/types/database";
import { getSupabasePublicEnv } from "./env";

/**
 * Klient Supabase dla Server Components, Server Actions i Route Handlers.
 * Działa w kontekście zalogowanego użytkownika (sesja z ciasteczek),
 * więc obowiązuje go RLS. Tworzymy nowy klient na każde żądanie.
 */
export async function createClient() {
  const cookieStore = await cookies();
  const { url, anonKey } = getSupabasePublicEnv();

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Wywołanie z Server Component — tam nie można ustawiać ciasteczek.
          // To bezpieczne: sesję odświeża middleware przy każdym żądaniu.
        }
      },
    },
  });
}
