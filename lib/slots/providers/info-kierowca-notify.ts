import "server-only";

import type { SlotProvider, SlotQuery, AvailableSlot } from "../types";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptSession } from "@/lib/crypto/session";

type PortalExam = {
  practiceId: string | null;
  practiceDateTime: string | null;
  theoryId: string | null;
  theoryDateTime: string | null;
  examType: "Practice" | "Theoretical";
  placePracticeAmount: number;
  placeTheoryAmount: number;
  category: string;
  organizationId: number;
  organizationName: string;
};

type PortalResponse = {
  examCollectionForDay?: Array<{
    date: string;
    examCollections: PortalExam[];
  }>;
};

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
    // Tymczasowo wymuszamy ID Rybnika (49). Później zrobimy mapowanie externalId.
    const portalOrgId = query.organizationId === 50 ? 49 : query.organizationId;

    const body = {
      startDate: query.dateFrom,
      organizationId: [portalOrgId],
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

    const data = (await res.json()) as PortalResponse;
    return this.mapResponse(data, query);
  }

  private mapResponse(data: PortalResponse, query: SlotQuery): AvailableSlot[] {
    const results: AvailableSlot[] = [];

    for (const day of data.examCollectionForDay ?? []) {
      for (const exam of day.examCollections ?? []) {
        const isPractice = exam.examType === "Practice";
        const isTheory = exam.examType === "Theoretical";

        const places = isPractice ? exam.placePracticeAmount : exam.placeTheoryAmount;
        if (places <= 0) continue;

        const datetime = isPractice ? exam.practiceDateTime : exam.theoryDateTime;
        if (!datetime) continue;

        if (query.examType === "practice" && !isPractice) continue;
        if (query.examType === "theory" && !isTheory) continue;
        if (exam.category !== query.category) continue;

        results.push({
          organizationId: exam.organizationId,
          organizationName: exam.organizationName,
          examType: isPractice ? "practice" : "theory",
          category: exam.category,
          examDatetime: datetime,
          raw: exam,
        });
      }
    }

    return results;
  }
}
