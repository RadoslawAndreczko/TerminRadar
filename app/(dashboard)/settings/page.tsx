import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { ChangePasswordForm } from "@/components/settings/change-password-form";
import { DeleteAccount } from "@/components/settings/delete-account";
import { EmailNotificationsToggle } from "@/components/settings/email-notifications-toggle";
import { ProfileForm } from "@/components/settings/profile-form";
import { SettingsSection } from "@/components/settings/settings-section";
import { ThemeSelector } from "@/components/settings/theme-selector";
import { PortalSessionForm } from "@/components/settings/portal-session-form";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Ustawienia" };

export default async function SettingsPage() {
  const user = await requireUser();
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email_notifications")
    .eq("id", user.id)
    .maybeSingle();

  const emailConfigured = Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

  // Sprawdź status sesji portalu
  const admin = createAdminClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: session } = await (admin as any)
    .from("portal_sessions")
    .select("status, expires_at")
    .eq("user_id", user.id)
    .maybeSingle();

  const hasActiveSession =
    session?.status === "active" &&
    new Date(session.expires_at) > new Date();

  return (
    <>
      <PageHeader title="Ustawienia" />

      <div className="bg-card rounded-xl border px-5 py-8 sm:px-8">
        <SettingsSection title="Profil" description="Imię widzisz w powitaniu i w e-mailach.">
          <ProfileForm fullName={profile?.full_name ?? ""} email={user.email} />
        </SettingsSection>

        <SettingsSection title="Powiadomienia" description="Jak chcesz dowiadywać się o wolnych terminach.">
          <EmailNotificationsToggle
            enabled={profile?.email_notifications ?? true}
            emailConfigured={emailConfigured}
          />
        </SettingsSection>

        <SettingsSection
          title="Sesja info-kierowca.pl"
          description="Potrzebna do sprawdzania terminów i wysyłania powiadomień."
        >
          <PortalSessionForm hasActiveSession={hasActiveSession} />
        </SettingsSection>

        <SettingsSection title="Hasło" description="Jeśli logujesz się linkiem z e-maila, możesz tu ustawić hasło.">
          <ChangePasswordForm />
        </SettingsSection>

        <SettingsSection title="Wygląd">
          <ThemeSelector />
        </SettingsSection>

        <SettingsSection title="Usunięcie konta" description="Trwale usuwa konto i wszystkie dane.">
          <DeleteAccount />
        </SettingsSection>
      </div>
    </>
  );
}
