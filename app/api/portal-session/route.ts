import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { encryptSession } from "@/lib/crypto/session";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Nie zalogowany" }, { status: 401 });
  }

  const body = await request.json();
  const cookies = body.cookies as string | undefined;

  if (!cookies || cookies.length < 20) {
    return NextResponse.json({ error: "Nieprawidłowe cookies" }, { status: 400 });
  }

  try {
    const encrypted = await encryptSession(cookies);
    const admin = createAdminClient();

    const expiresAt = new Date(Date.now() + 14 * 60 * 1000).toISOString();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (admin as any).from("portal_sessions").upsert(
      {
        user_id: user.id,
        encrypted_data: encrypted,
        expires_at: expiresAt,
        status: "active",
        last_used_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );

    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[portal-session]", err);
    return NextResponse.json({ error: "Nie udało się zapisać sesji" }, { status: 500 });
  }
}
