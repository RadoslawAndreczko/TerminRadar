import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { EXAM_TYPE_LABELS, categoryLabel } from "@/lib/constants/exam";
import { getEmailClient } from "@/lib/email/client";
import { newSlotsEmail, type EmailSlot } from "@/lib/email/templates/new-slots";
import { formatExamDateTime } from "@/lib/utils/format";
import type { Database, TablesInsert } from "@/types/database";

export type NotifySummary = {
  usersNotified: number;
  inApp: number;
  emailsSent: number;
  emailErrors: number;
};

/**
 * Powiadamia o terminach z found_slots, które mają notified = false:
 * - powiadomienie w aplikacji dla każdego terminu,
 * - jeden zbiorczy e-mail na użytkownika (jeśli ma włączone e-maile i Resend jest skonfigurowany),
 * - na końcu oznacza terminy jako notified.
 *
 * Wywoływane po każdym sprawdzeniu — przy okazji ponawia powiadomienia,
 * których nie udało się wysłać wcześniej.
 */
export async function notifyPendingSlots(
  admin: SupabaseClient<Database>,
  { monitorIds, limit = 500 }: { monitorIds?: string[]; limit?: number } = {},
): Promise<NotifySummary> {
  const summary: NotifySummary = { usersNotified: 0, inApp: 0, emailsSent: 0, emailErrors: 0 };

  let query = admin
    .from("found_slots")
    .select("id, user_id, organization_name, exam_type, category, exam_datetime, raw_data, monitors(name)")
    .eq("notified", false)
    .order("exam_datetime", { ascending: true })
    .limit(limit);
  if (monitorIds?.length) query = query.in("monitor_id", monitorIds);

  const { data: pending, error } = await query;
  if (error) {
    console.error("[notify] Nie udało się pobrać terminów do powiadomienia:", error);
    return summary;
  }
  if (!pending?.length) return summary;

  // Grupowanie po użytkowniku → jeden e-mail na osobę
  const byUser = new Map<string, typeof pending>();
  for (const slot of pending) {
    byUser.set(slot.user_id, [...(byUser.get(slot.user_id) ?? []), slot]);
  }

  const { data: profiles } = await admin
    .from("profiles")
    .select("id, email, full_name, email_notifications")
    .in("id", [...byUser.keys()]);
  const profileById = new Map((profiles ?? []).map((p) => [p.id, p]));

  const email = getEmailClient();
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const handledIds: string[] = [];

  for (const [userId, slots] of byUser) {
    const profile = profileById.get(userId);
    const described = slots.map((slot) => {
      const monitorName = slot.monitors?.name ?? "Obserwacja";
      const isTestData = isTestSlot(slot.raw_data);
      return {
        slot,
        monitorName,
        isTestData,
        title: `Nowy termin: ${EXAM_TYPE_LABELS[slot.exam_type].toLowerCase()} ${categoryLabel(slot.category)}`,
        message: `${slot.organization_name}, ${formatExamDateTime(slot.exam_datetime)}${isTestData ? " (test)" : ""}`,
      };
    });

    // --- W aplikacji
    const inAppRows: TablesInsert<"notifications">[] = described.map((d) => ({
      user_id: userId,
      found_slot_id: d.slot.id,
      type: "in_app",
      title: d.title,
      message: d.message,
    }));
    const { error: inAppError } = await admin.from("notifications").insert(inAppRows);
    if (inAppError) {
      // Bez zapisu w aplikacji nie oznaczamy terminów — spróbujemy przy następnym przebiegu.
      console.error(`[notify] Zapis powiadomień dla ${userId} nieudany:`, inAppError);
      continue;
    }
    summary.inApp += inAppRows.length;
    summary.usersNotified++;
    handledIds.push(...slots.map((s) => s.id));

    // --- E-mail
    if (!email || !profile?.email || !profile.email_notifications) continue;
    try {
      const emailSlots: EmailSlot[] = described.map((d) => ({
        organizationName: d.slot.organization_name,
        examType: d.slot.exam_type,
        category: d.slot.category,
        examDatetime: d.slot.exam_datetime,
        monitorName: d.monitorName,
        isTestData: d.isTestData,
      }));
      await email.send({ to: profile.email, ...newSlotsEmail({ name: profile.full_name, slots: emailSlots, siteUrl }) });
      summary.emailsSent++;

      // Dziennik wysłanych e-maili (nie pokazujemy go w dzwonku)
      await admin.from("notifications").insert(
        described.map((d) => ({
          user_id: userId,
          found_slot_id: d.slot.id,
          type: "email" as const,
          title: d.title,
          message: `Wysłano e-mail na ${profile.email}`,
          is_read: true,
        })),
      );
    } catch (err) {
      summary.emailErrors++;
      console.error(`[notify] E-mail do ${userId} nieudany:`, err);
    }
  }

  if (handledIds.length) {
    const { error: markError } = await admin.from("found_slots").update({ notified: true }).in("id", handledIds);
    if (markError) console.error("[notify] Nie udało się oznaczyć terminów:", markError);
  }

  return summary;
}

function isTestSlot(raw: unknown) {
  return typeof raw === "object" && raw !== null && (raw as { source?: unknown }).source === "mock";
}
