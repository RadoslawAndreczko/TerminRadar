import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { z } from "zod";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { SlotFilters, type SlotView } from "@/components/slots/slot-filters";
import { SlotItem, type SlotListItem } from "@/components/slots/slot-item";
import { Button } from "@/components/ui/button";
import { BOOKING_PORTAL_URL } from "@/lib/constants/exam";
import { createClient } from "@/lib/supabase/server";
import { plural } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Znalezione terminy" };

const PAGE_SIZE = 20;

const searchSchema = z.object({
  view: z.enum(["upcoming", "all"]).catch("upcoming"),
  monitor: z.uuid().nullable().catch(null),
  type: z.enum(["theory", "practice"]).nullable().catch(null),
  page: z.coerce.number().int().min(1).catch(1),
});

export default async function SlotsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const params = searchSchema.parse({
    view: raw.view ?? "upcoming",
    monitor: raw.monitor ?? null,
    type: raw.type ?? null,
    page: raw.page ?? 1,
  });
  const view: SlotView = params.view;
  const now = new Date();

  const supabase = await createClient();

  let query = supabase
    .from("found_slots")
    .select("id, organization_name, exam_type, exam_datetime, category, raw_data, created_at, monitors(name)", {
      count: "exact",
    });
  if (view === "upcoming") {
    query = query.gte("exam_datetime", now.toISOString()).order("exam_datetime", { ascending: true });
  } else {
    query = query.order("created_at", { ascending: false }).order("exam_datetime", { ascending: true });
  }
  if (params.monitor) query = query.eq("monitor_id", params.monitor);
  if (params.type) query = query.eq("exam_type", params.type);

  const from = (params.page - 1) * PAGE_SIZE;
  const [{ data: slots, count, error }, { data: monitors }] = await Promise.all([
    query.range(from, from + PAGE_SIZE - 1),
    supabase.from("monitors").select("id, name").order("created_at", { ascending: false }),
  ]);
  if (error) throw new Error("Nie udało się pobrać terminów.");

  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = Boolean(params.monitor || params.type);

  const pageHref = (page: number) => {
    const sp = new URLSearchParams();
    if (view !== "upcoming") sp.set("view", view);
    if (params.monitor) sp.set("monitor", params.monitor);
    if (params.type) sp.set("type", params.type);
    if (page > 1) sp.set("page", String(page));
    const qs = sp.toString();
    return qs ? `/slots?${qs}` : "/slots";
  };

  return (
    <>
      <PageHeader
        title="Znalezione terminy"
        description="Wolne terminy pasujące do twoich obserwacji. Rezerwujesz je w oficjalnym portalu zapisów."
        actions={
          <Button asChild variant="outline">
            <a href={BOOKING_PORTAL_URL} target="_blank" rel="noopener noreferrer">
              Portal zapisów
              <ExternalLink aria-hidden />
            </a>
          </Button>
        }
      />

      <SlotFilters
        monitors={monitors ?? []}
        view={view}
        monitorId={params.monitor}
        examType={params.type}
      />

      {!slots?.length ? (
        <EmptyState
          icon={CalendarCheck}
          title={hasFilters ? "Brak terminów dla tych filtrów" : view === "upcoming" ? "Brak nadchodzących terminów" : "Historia jest pusta"}
          description={
            hasFilters
              ? "Zmień filtry albo pokaż wszystkie obserwacje."
              : "Gdy znajdziemy termin pasujący do twojej obserwacji, pojawi się tutaj i dostaniesz powiadomienie."
          }
          action={
            hasFilters ? (
              <Button asChild variant="outline">
                <Link href={view === "all" ? "/slots?view=all" : "/slots"}>Wyczyść filtry</Link>
              </Button>
            ) : (
              <Button asChild>
                <Link href="/monitors">Przejdź do obserwacji</Link>
              </Button>
            )
          }
        />
      ) : (
        <>
          <p className="text-muted-foreground mb-3 text-sm" aria-live="polite">
            {view === "upcoming" ? "Nadchodzące: " : "W historii: "}
            {plural(total, "termin", "terminy", "terminów")}
          </p>
          <ul className="bg-card divide-y rounded-xl border">
            {(slots as SlotListItem[]).map((slot) => (
              <SlotItem key={slot.id} slot={slot} now={now} showMonitor={!params.monitor} />
            ))}
          </ul>

          {totalPages > 1 ? (
            <nav aria-label="Strony" className="mt-6 flex items-center justify-between gap-3">
              <PageLink href={pageHref(params.page - 1)} disabled={params.page <= 1} direction="prev" />
              <span className="text-muted-foreground text-sm">
                Strona {params.page} z {totalPages}
              </span>
              <PageLink href={pageHref(params.page + 1)} disabled={params.page >= totalPages} direction="next" />
            </nav>
          ) : null}
        </>
      )}
    </>
  );
}

function PageLink({ href, disabled, direction }: { href: string; disabled: boolean; direction: "prev" | "next" }) {
  const content =
    direction === "prev" ? (
      <>
        <ChevronLeft aria-hidden /> Poprzednia
      </>
    ) : (
      <>
        Następna <ChevronRight aria-hidden />
      </>
    );
  if (disabled) {
    return (
      <Button variant="outline" size="sm" disabled>
        {content}
      </Button>
    );
  }
  return (
    <Button asChild variant="outline" size="sm">
      <Link href={href}>{content}</Link>
    </Button>
  );
}
