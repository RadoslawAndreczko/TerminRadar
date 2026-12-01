/**
 * Ustawienia aplikacji w jednym miejscu — zmiana nazwy produktu
 * wymaga edycji tylko tego pliku.
 */
export const siteConfig = {
  name: "TerminRadar",
  description:
    "Monitoruj wolne terminy egzaminów na prawo jazdy i dostawaj powiadomienie, gdy pojawi się pasujący.",
} as const;

/** Trasy dostępne bez logowania. */
export const PUBLIC_ROUTES = ["/login", "/register", "/reset-password"] as const;

/**
 * Prefiksy tras technicznych (callbacki Supabase, API) — middleware je przepuszcza.
 * Route handlery w /api/ muszą same sprawdzać uprawnienia (sesja lub sekret crona).
 */
export const PUBLIC_PREFIXES = ["/auth/", "/api/"] as const;

/** Dokąd trafia użytkownik po zalogowaniu. */
export const DEFAULT_LOGIN_REDIRECT = "/";
