import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarCheck, Plus, Radar } from "lucide-react";

import { EmptyState } from "@/components/layout/empty-state";
import { ProviderNotice } from "@/components/monitors/provider-notice";
import { SlotItem, type SlotListItem } from "@/components/slots/slot-item";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EXAM_TYPE_LABELS, categoryLabel } from "@/lib/constants/exam";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateRange, formatRelative } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Pulpit" };

/** Pulpit: podsumowanie, obserwacje w skrócie i ostatnio znalezione terminy. */
export default async function DashboardPage() {
  const user = await requireUser();
  const supabase = await createClient();
  const now = new Date();

  const [activeCount, upcomingCount, unreadCount, monitorsRes, slotsRes] = await Promise.all([
    supabase.from("monitors").select("id", { count: "exact", head: true }).eq("is_active", true),
    supabase.from("found_slots").select("id", { count: "exact", head: true }).gte("exam_datetime", now.toISOString()),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("type", "in_app")
      .eq("is_read", false),
    supabase
      .from("monitors")
      .select("id, name, is_active, exam_type, category, date_from, date_to, last_checked_at")
      .order("is_active", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(4),
    supabase
      .from("found_slots")
      .select("id, organization_name, exam_type, exam_datetime, category, raw_data, created_at, monitors(name)")
      .gte("exam_datetime", now.toISOString())
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const monitors = monitorsRes.data ?? [];
  const slots = (slotsRes.data ?? []) as SlotListItem[];
  const firstName = user.fullName?.split(" ")[0];

  if (monitors.length === 0) {
    return (
      <div className="grid gap-8">
        <Greeting firstName={firstName} subtitle="Zacznij od ustawienia pierwszej obserwacji." />
        <EmptyState
          icon={Radar}
          title="Ustaw pierwszą obserwację"
          description="Wybierz ośrodki WORD, kategorię i dni, które ci pasują. Gdy pojawi się taki wolny termin, dostaniesz e-mail i powiadomienie w aplikacji."
          action={
            <Button asChild size="lg">
              <Link href="/monitors/new">
                <Plus aria-hidden />
                Dodaj obserwację
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="grid gap-10">
      <Greeting firstName={firstName} subtitle="Tak wygląda twoje szukanie terminu." />

      <ProviderNotice />

      <div className="-mt-4 grid grid-cols-3 gap-3">
        <Stat label="Aktywne obserwacje" value={activeCount.count ?? 0} href="/monitors" />
        <Stat label="Nadchodzące terminy" value={upcomingCount.count ?? 0} href="/slots" highlight />
        <Stat label="Nieprzeczytane" value={unreadCount.count ?? 0} href="/notifications" />
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <section aria-labelledby="monitors-heading">
          <SectionHeader id="monitors-heading" title="Obserwacje" href="/monitors" linkLabel="Wszystkie" />
          <ul className="bg-card divide-y rounded-xl border">
            {monitors.map((m) => (
              <li key={m.id}>
                <Link
                  href={`/monitors/${m.id}/edit`}
                  className="hover:bg-accent/50 focus-visible:bg-accent/50 flex items-start justify-between gap-3 px-4 py-3.5 outline-none sm:px-5"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{m.name}</span>
                    <span className="text-muted-foreground block text-sm">
                      {EXAM_TYPE_LABELS[m.exam_type]} {categoryLabel(m.category)}, {formatDateRange(m.date_from, m.date_to)}
                    </span>
                    <span className="text-muted-foreground block text-xs">
                      {m.last_checked_at ? `Sprawdzono ${formatRelative(m.last_checked_at, now)}` : "Jeszcze nie sprawdzano"}
                    </span>
                  </span>
                  {m.is_active ? <Badge variant="success">Aktywna</Badge> : <Badge variant="warning">Wstrzymana</Badge>}
                </Link>
              </li>
            ))}
          </ul>
          <Button asChild variant="ghost" className="mt-2">
            <Link href="/monitors/new">
              <Plus aria-hidden />
              Nowa obserwacja
            </Link>
          </Button>
        </section>

        <section aria-labelledby="slots-heading">
          <SectionHeader id="slots-heading" title="Ostatnio znalezione" href="/slots" linkLabel="Wszystkie terminy" />
          {slots.length === 0 ? (
            <div className="bg-card text-muted-foreground flex items-center gap-3 rounded-xl border border-dashed px-5 py-8 text-sm">
              <CalendarCheck className="size-5 shrink-0" aria-hidden />
              Na razie brak wolnych terminów. Sprawdzamy dalej — dostaniesz powiadomienie, gdy coś się pojawi.
            </div>
          ) : (
            <ul className="bg-card divide-y rounded-xl border">
              {slots.map((slot) => (
                <SlotItem key={slot.id} slot={slot} now={now} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Greeting({ firstName, subtitle }: { firstName?: string; subtitle: string }) {
  return (
    <div>
      <h1 className="text-3xl font-semibold sm:text-4xl">{firstName ? `Cześć, ${firstName}` : "Twój pulpit"}</h1>
      <p className="text-muted-foreground mt-2">{subtitle}</p>
    </div>
  );
}

function SectionHeader({ id, title, href, linkLabel }: { id: string; title: string; href: string; linkLabel: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 id={id} className="text-xl font-semibold">
        {title}
      </h2>
      <Link href={href} className="text-primary inline-flex items-center gap-1 text-sm font-semibold hover:underline">
        {linkLabel}
        <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </div>
  );
}

function Stat({ label, value, href, highlight }: { label: string; value: number; href: string; highlight?: boolean }) {
  return (
    <Link
      href={href}
      className="bg-card hover:border-primary/40 focus-visible:ring-ring/50 rounded-xl border px-4 py-3.5 outline-none focus-visible:ring-[3px] sm:px-5 sm:py-4"
    >
      <span className="text-muted-foreground block text-xs sm:text-sm">{label}</span>
      <span
        className={`font-display mt-1 block text-3xl font-semibold tabular-nums sm:text-4xl ${highlight && value > 0 ? "text-success" : ""}`}
      >
        {value}
      </span>
    </Link>
  );
}
