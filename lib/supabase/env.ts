/**
 * Publiczne zmienne Supabase (bezpieczne po stronie przeglądarki — dostęp do
 * danych i tak ogranicza RLS). Rzucamy czytelny błąd, gdy brakuje konfiguracji.
 */
export function getSupabasePublicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Brak konfiguracji Supabase. Ustaw NEXT_PUBLIC_SUPABASE_URL i NEXT_PUBLIC_SUPABASE_ANON_KEY w pliku .env.local (wzór: .env.example).",
    );
  }

  return { url, anonKey };
}
