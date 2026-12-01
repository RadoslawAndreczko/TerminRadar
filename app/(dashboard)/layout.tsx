import { Logo } from "@/components/brand/logo";
import { MainNav } from "@/components/layout/main-nav";
import { MobileNav } from "@/components/layout/mobile-nav";
import { NotificationBell } from "@/components/layout/notification-bell";
import { UserMenu } from "@/components/layout/user-menu";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/**
 * Układ części dla zalogowanych:
 * - nagłówek: logo, nawigacja (od tabletu), dzwonek, menu konta
 * - telefon: nawigacja w dolnym pasku
 */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const supabase = await createClient();

  const [{ count: unreadCount }, { data: recent }] = await Promise.all([
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("type", "in_app")
      .eq("is_read", false),
    supabase
      .from("notifications")
      .select("id, title, message, is_read, created_at")
      .eq("type", "in_app")
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  return (
    <div className="min-h-dvh">
      <a
        href="#tresc"
        className="bg-primary text-primary-foreground sr-only z-50 rounded-md px-4 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Przejdź do treści
      </a>
      <header className="bg-card/85 sticky top-0 z-40 border-b backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Logo />
          <MainNav />
          <div className="ml-auto flex items-center gap-1">
            <NotificationBell unreadCount={unreadCount ?? 0} notifications={recent ?? []} />
            <UserMenu fullName={user.fullName} email={user.email} />
          </div>
        </div>
      </header>
      <main id="tresc" className="mx-auto max-w-6xl px-4 pt-8 pb-28 sm:px-6 sm:pt-10 md:pb-16">
        {children}
      </main>
      <MobileNav />
    </div>
  );
}
