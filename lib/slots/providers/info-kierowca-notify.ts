import "server-only";

import type { SlotProvider, SlotQuery, AvailableSlot } from "../types";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptSession } from "@/lib/crypto/session";

/**
 * Provider info-kierowca.pl — tylko odczyt terminów (powiadomienia).
 */
export class InfoKierowcaNotifyProvider implements SlotProvider {
  readonly id = "info-kierowca-notify";
  readonly isEnabled = true;
  readonly isTestData = false;

  async fetchSlots(query: SlotQuery): Promise<AvailableSlot[]> {
    const admin = createAdminClient();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: sessions } = await (admin as any)
      .from("portal_sessions")
      .select("encrypted_data, expires_at, status, user_id")
      .eq("status", "active")
      .gt("expires_at", new Date().toISOString())
      .limit(1);

    if (!sessions?.length) return [];

    const session = sessions[0];
    let cookies: string;
    try {
      cookies = await decryptSession(session.encrypted_data);
    } catch {
      return [];
    }

    await this.refreshSession(cookies).catch(() => {});
    return this.fetchFromPortal(query, cookies);
  }

  private async refreshSession(cookies: string) {
    await fetch("https://info-kierowca.pl/bknd/auth/api/v1/jwt/refresh", {
      method: "POST",
      headers: {
        Cookie: cookies,
        "Content-Type": "application/json",
      },
    });
  }

  private async fetchFromPortal(
    query: SlotQuery,
    cookies: string
  ): Promise<AvailableSlot[]> {
    const body = {
      startDate: query.dateFrom,
      organizationId: [query.organizationId],
    };

    const res = await fetch(
      "https://info-kierowca.pl/bknd/exam/api/v1/Schedules/user/OneCenterExam",
      {
        method: "POST",
        headers: {
          Cookie: cookies,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      }
    );

    if (!res.ok) return [];

    const data = await res.json();
    return this.mapResponse(data, query);
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  private mapResponse(_data: unknown, _query: SlotQuery): AvailableSlot[] {
    // TODO: uzupełnij mapowanie po zrzucie prawdziwej odpowiedzi z portalu
    return [];
  }
}
