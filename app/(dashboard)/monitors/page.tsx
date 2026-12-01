import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Radar } from "lucide-react";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { MonitorCard } from "@/components/monitors/monitor-card";
import { ProviderNotice } from "@/components/monitors/provider-notice";
import { Button } from "@/components/ui/button";
import { MAX_MONITORS_PER_USER } from "@/lib/constants/exam";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Obserwacje" };

export default async function MonitorsPage() {
  const supabase = await createClient();
  const { data: monitors, error } = await supabase
    .from("monitors")
    .select("*, found_slots(count)")
    .order("is_active", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw new Error("Nie udało się pobrać obserwacji.");

  const list = monitors ?? [];
  const limitReached = list.length >= MAX_MONITORS_PER_USER;
  const activeCount = list.filter((m) => m.is_active).length;

  const addButton = limitReached ? (
    <Button disabled title={`Limit to ${MAX_MONITORS_PER_USER} obserwacji`}>
      <Plus aria-hidden />
      Nowa obserwacja
    </Button>
  ) : (
    <Button asChild>
      <Link href="/monitors/new">
        <Plus aria-hidden />
        Nowa obserwacja
      </Link>
    </Button>
  );

  return (
    <>
      <PageHeader
        title="Obserwacje"
        description={
          list.length
            ? `Aktywne: ${activeCount} z ${list.length}. Wstrzymaj obserwację, gdy chwilowo nie szukasz terminu.`
            : "Ustaw, jakiego terminu szukasz — resztą zajmiemy się my."
        }
        actions={list.length ? addButton : null}
      />

      <ProviderNotice />

      {list.length === 0 ? (
        <EmptyState
          icon={Radar}
          title="Nie masz jeszcze obserwacji"
          description="Obserwacja to zapisane kryteria: ośrodki WORD, kategoria, typ egzaminu i dni, które ci pasują. Gdy pojawi się taki termin, dostaniesz powiadomienie."
          action={addButton}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map(({ found_slots, ...monitor }) => (
            <MonitorCard key={monitor.id} monitor={monitor} foundCount={found_slots?.[0]?.count ?? 0} />
          ))}
        </div>
      )}

      {limitReached ? (
        <p className="text-muted-foreground mt-6 text-sm">
          Masz maksymalną liczbę obserwacji ({MAX_MONITORS_PER_USER}). Usuń nieaktualną, żeby dodać nową.
        </p>
      ) : null}
    </>
  );
}
