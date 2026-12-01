import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

import type { Database } from "@/types/database";
import { DEFAULT_LOGIN_REDIRECT, PUBLIC_PREFIXES, PUBLIC_ROUTES } from "@/lib/config";

/**
 * Odświeża sesję Supabase przy każdym żądaniu i pilnuje dostępu do tras:
 * - niezalogowany na chronionej trasie → /login?next=<ścieżka>
 * - zalogowany na /login, /register, /reset-password → dashboard
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    // Bez konfiguracji nie da się sprawdzić sesji. Przepuszczamy żądanie —
    // strona rzuci czytelny błąd z getSupabasePublicEnv() o brakujących zmiennych.
    return response;
  }

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        // Nagłówki no-cache — odpowiedź z ciasteczkami sesji nie może trafić do cache CDN.
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // WAŻNE: między createServerClient a getClaims() nie umieszczaj innej logiki.
  // getClaims() weryfikuje podpis JWT (w razie potrzeby odświeża token),
  // w przeciwieństwie do getSession(), której nie wolno ufać po stronie serwera.
  const { data } = await supabase.auth.getClaims();
  const isLoggedIn = Boolean(data?.claims?.sub);

  const { pathname, search } = request.nextUrl;
  const isPublicRoute = (PUBLIC_ROUTES as readonly string[]).includes(pathname);
  const isPublicPrefix = PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  if (!isLoggedIn && !isPublicRoute && !isPublicPrefix) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    if (pathname !== "/") {
      loginUrl.searchParams.set("next", pathname + search);
    }
    return redirectWithCookies(loginUrl, response);
  }

  if (isLoggedIn && isPublicRoute) {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = DEFAULT_LOGIN_REDIRECT;
    homeUrl.search = "";
    return redirectWithCookies(homeUrl, response);
  }

  // Zwracamy dokładnie ten obiekt response — zawiera odświeżone ciasteczka sesji.
  return response;
}

/** Przekierowanie z zachowaniem ciasteczek odświeżonej sesji. */
function redirectWithCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  from.headers.forEach((value, key) => {
    if (key.toLowerCase() === "cache-control" || key.toLowerCase() === "expires" || key.toLowerCase() === "pragma") {
      redirect.headers.set(key, value);
    }
  });
  return redirect;
}
