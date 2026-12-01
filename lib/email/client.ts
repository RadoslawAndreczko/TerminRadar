import "server-only";

import { Resend } from "resend";

export type OutgoingEmail = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

/**
 * Klient e-mail (Resend). Zwraca null, gdy brakuje konfiguracji —
 * wtedy aplikacja działa dalej, a powiadomienia trafiają tylko do aplikacji.
 */
export function getEmailClient() {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return null;

  const resend = new Resend(apiKey);

  return {
    async send(email: OutgoingEmail) {
      const { error } = await resend.emails.send({
        from,
        to: email.to,
        subject: email.subject,
        html: email.html,
        text: email.text,
      });
      if (error) throw new Error(`Resend: ${error.name} — ${error.message}`);
    },
  };
}
