import { BOOKING_PORTAL_URL, EXAM_TYPE_LABELS, categoryLabel } from "@/lib/constants/exam";
import { siteConfig } from "@/lib/config";
import { formatExamDateTime, plural } from "@/lib/utils/format";
import type { ExamType } from "@/types/database";

export type EmailSlot = {
  organizationName: string;
  examType: ExamType;
  category: string;
  examDatetime: string;
  monitorName: string;
  isTestData: boolean;
};

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** E-mail z listą nowych terminów (HTML + wersja tekstowa). */
export function newSlotsEmail({
  name,
  slots,
  siteUrl,
}: {
  name: string | null;
  slots: EmailSlot[];
  siteUrl: string;
}) {
  const shown = slots.slice(0, 15);
  const hiddenCount = slots.length - shown.length;
  const testNote = slots.some((s) => s.isTestData);
  const subject =
    slots.length === 1
      ? `Wolny termin: ${EXAM_TYPE_LABELS[slots[0].examType].toLowerCase()} ${categoryLabel(slots[0].category)}, ${slots[0].organizationName}`
      : `Nowe wolne terminy egzaminu: ${plural(slots.length, "termin", "terminy", "terminów")}`;

  const greeting = name ? `Cześć ${name.split(" ")[0]},` : "Cześć,";
  const intro =
    slots.length === 1
      ? "znaleźliśmy wolny termin pasujący do Twojej obserwacji:"
      : `znaleźliśmy ${plural(slots.length, "wolny termin", "wolne terminy", "wolnych terminów")} pasujące do Twoich obserwacji:`;

  const rowsHtml = shown
    .map(
      (slot) => `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #e5e7eb;">
          <div style="font-weight:bold;color:#1c2230;">${escapeHtml(formatExamDateTime(slot.examDatetime))}</div>
          <div style="color:#4b5563;font-size:14px;margin-top:2px;">
            ${escapeHtml(EXAM_TYPE_LABELS[slot.examType])}, kat. ${escapeHtml(categoryLabel(slot.category))} — ${escapeHtml(slot.organizationName)}
          </div>
          <div style="color:#9ca3af;font-size:12px;margin-top:2px;">Obserwacja: ${escapeHtml(slot.monitorName)}</div>
        </td>
      </tr>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="pl">
  <body style="margin:0;padding:24px;background:#f5f6f8;font-family:Arial,Helvetica,sans-serif;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px;padding:28px;">
      <div style="display:inline-block;background:#1f4fd1;color:#fff;font-weight:bold;border-radius:6px;padding:4px 9px;">L</div>
      <span style="font-weight:bold;color:#1c2230;margin-left:8px;">${siteConfig.name}</span>
      <p style="color:#1c2230;font-size:16px;line-height:1.5;margin:24px 0 8px;">${greeting}<br/>${intro}</p>
      ${testNote ? `<p style="background:#fef3c7;color:#92400e;padding:8px 12px;border-radius:6px;font-size:13px;">To terminy testowe z trybu deweloperskiego — nie da się ich zarezerwować.</p>` : ""}
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">${rowsHtml}</table>
      ${hiddenCount > 0 ? `<p style="color:#4b5563;font-size:14px;">…i ${plural(hiddenCount, "kolejny termin", "kolejne terminy", "kolejnych terminów")} w aplikacji.</p>` : ""}
      <p style="color:#4b5563;font-size:14px;line-height:1.5;margin-top:20px;">Wolne terminy szybko znikają — zarezerwuj go od razu w portalu zapisów.</p>
      <p style="margin:24px 0 8px;">
        <a href="${BOOKING_PORTAL_URL}" style="background:#1f4fd1;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block;">Zarezerwuj w portalu zapisów</a>
      </p>
      <p style="margin:0;"><a href="${siteUrl}/slots" style="color:#1f4fd1;font-size:14px;">Zobacz wszystkie znalezione terminy</a></p>
      <p style="color:#9ca3af;font-size:12px;line-height:1.5;margin-top:28px;">
        Dostajesz tę wiadomość, bo masz aktywną obserwację w ${siteConfig.name}.
        E-maile wyłączysz w <a href="${siteUrl}/settings" style="color:#9ca3af;">ustawieniach</a>.
      </p>
    </div>
  </body>
</html>`;

  const text = [
    greeting,
    intro,
    "",
    ...(testNote ? ["(Terminy testowe z trybu deweloperskiego — nie da się ich zarezerwować.)", ""] : []),
    ...shown.map(
      (slot) =>
        `• ${formatExamDateTime(slot.examDatetime)} — ${EXAM_TYPE_LABELS[slot.examType]}, kat. ${categoryLabel(slot.category)}, ${slot.organizationName} (obserwacja: ${slot.monitorName})`,
    ),
    ...(hiddenCount > 0 ? [`…i ${hiddenCount} więcej w aplikacji.`] : []),
    "",
    `Zarezerwuj: ${BOOKING_PORTAL_URL}`,
    `Wszystkie terminy: ${siteUrl}/slots`,
    "",
    `E-maile wyłączysz w ustawieniach: ${siteUrl}/settings`,
  ].join("\n");

  return { subject, html, text };
}
