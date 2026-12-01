import "server-only";

import { headers } from "next/headers";

/**
 * Bazowy adres aplikacji do linków w e-mailach (magic link, reset hasła).
 * Kolejność: NEXT_PUBLIC_SITE_URL → nagłówek Origin żądania → localhost.
 */
export async function getSiteUrl() {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, "");

  const headerList = await headers();
  const origin = headerList.get("origin");
  if (origin) return origin;

  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  if (host) {
    const proto = headerList.get("x-forwarded-proto") ?? "https";
    return `${proto}://${host}`;
  }

  return "http://localhost:3000";
}

/**
 * Zabezpieczenie przed open redirect: przyjmujemy tylko ścieżki wewnętrzne
 * ("/coś"), nigdy pełne adresy ani "//inna-domena".
 */
export function safeRedirectPath(path: string | null | undefined, fallback = "/") {
  if (!path || !path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) {
    return fallback;
  }
  return path;
}
