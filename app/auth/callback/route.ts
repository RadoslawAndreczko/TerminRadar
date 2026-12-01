import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";

import { DEFAULT_LOGIN_REDIRECT } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { safeRedirectPath } from "@/lib/utils/site-url";

/**
 * Cel linków z e-maili Supabase (potwierdzenie konta, magic link, reset hasła).
 *
 * Obsługuje oba formaty linków:
 * - ?code=…                 (domyślny przepływ PKCE — link otwierany w tej samej przeglądarce)
 * - ?token_hash=…&type=…    (własny szablon e-maila — działa na dowolnym urządzeniu, patrz README)
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeRedirectPath(searchParams.get("next"), DEFAULT_LOGIN_REDIRECT);

  // Supabase dokleja error_code, gdy link wygasł lub został już użyty.
  if (searchParams.get("error_code") || searchParams.get("error")) {
    return redirectTo(request, "/login", { error: "link" });
  }

  const supabase = await createClient();
  let failed = true;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    failed = Boolean(error);
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    failed = Boolean(error);
  }

  if (failed) {
    return redirectTo(request, "/login", { error: "link" });
  }

  // Link z resetu hasła zawsze prowadzi do formularza nowego hasła.
  return redirectTo(request, type === "recovery" ? "/update-password" : next);
}

function redirectTo(request: NextRequest, path: string, params?: Record<string, string>) {
  const url = request.nextUrl.clone();
  const [pathname, query] = path.split("?");
  url.pathname = pathname;
  url.search = query ? `?${query}` : "";
  Object.entries(params ?? {}).forEach(([key, value]) => url.searchParams.set(key, value));
  return NextResponse.redirect(url);
}
