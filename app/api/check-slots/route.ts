import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

import { runSlotCheck } from "@/lib/slots/check";

/**
 * Endpoint workera: sprawdza wszystkie aktywne obserwacje.
 *
 * Wywołuje go harmonogram (Vercel Cron, GitHub Actions, Supabase pg_cron…)
 * z nagłówkiem:  Authorization: Bearer <CRON_SECRET>
 * Vercel Cron dokleja ten nagłówek automatycznie, gdy ustawisz CRON_SECRET.
 *
 * Przykład ręcznego wywołania:
 *   curl -X POST https://twoja-domena.pl/api/check-slots -H "Authorization: Bearer $CRON_SECRET"
 */
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

function isAuthorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false; // bez sekretu endpoint jest zamknięty
  const header = request.headers.get("authorization") ?? "";
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header);
  return received.length === expected.length && timingSafeEqual(received, expected);
}

async function handle(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const started = Date.now();
  try {
    const summary = await runSlotCheck({ limit: 500 });
    return NextResponse.json({ ok: true, durationMs: Date.now() - started, ...summary });
  } catch (err) {
    console.error("[api/check-slots]", err);
    return NextResponse.json({ ok: false, error: "Check failed" }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
