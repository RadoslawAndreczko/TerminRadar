"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle, MoreHorizontal, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { checkMonitorNow, deleteMonitor, setMonitorActive } from "@/app/(dashboard)/monitors/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { EXAM_TYPE_LABELS, categoryLabel } from "@/lib/constants/exam";
import { wordCenterName } from "@/lib/data/word-centers";
import { cn } from "@/lib/utils";
import { todayKey } from "@/lib/utils/dates";
import { formatDateRange, formatHours, formatRelative, formatWeekdays, plural } from "@/lib/utils/format";
import type { Monitor } from "@/types/database";

export function MonitorCard({ monitor, foundCount }: { monitor: Monitor; foundCount: number }) {
  const router = useRouter();
  const [isActive, setIsActive] = React.useState(monitor.is_active);
  const [togglePending, startToggle] = React.useTransition();
  const [checkPending, startCheck] = React.useTransition();
  const [deletePending, startDelete] = React.useTransition();
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  React.useEffect(() => setIsActive(monitor.is_active), [monitor.is_active]);

  const expired = monitor.date_to < todayKey();
  const centers = monitor.organization_ids;
  const shownCenters = centers.slice(0, 3).map(wordCenterName).join(", ");
  const moreCenters = centers.length - 3;

  function toggleActive(next: boolean) {
    setIsActive(next); // optymistycznie
    startToggle(async () => {
      const result = await setMonitorActive(monitor.id, next);
      if (result.ok) {
        toast.success(result.message);
      } else {
        setIsActive(!next);
        toast.error(result.error);
      }
    });
  }

  function checkNow() {
    startCheck(async () => {
      const result = await checkMonitorNow(monitor.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      if (result.data && result.data.newSlots > 0) {
        toast.success(result.message, {
          description: result.data.isTestData ? "Tryb testowy — to przykładowe terminy." : undefined,
          action: { label: "Pokaż", onClick: () => router.push(`/slots?monitor=${monitor.id}`) },
        });
      } else {
        toast.info(result.message);
      }
      router.refresh();
    });
  }

  function remove() {
    startDelete(async () => {
      const result = await deleteMonitor(monitor.id);
      if (result.ok) {
        toast.success(result.message);
        setConfirmOpen(false);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  const status = expired ? (
    <Badge variant="secondary">Zakres minął</Badge>
  ) : isActive ? (
    <Badge variant="success">Aktywna</Badge>
  ) : (
    <Badge variant="warning">Wstrzymana</Badge>
  );

  return (
    <article
      className={cn(
        "bg-card flex flex-col rounded-xl border shadow-xs transition-opacity",
        (!isActive || expired) && "opacity-80",
      )}
    >
      <header className="flex items-start justify-between gap-3 px-5 pt-5">
        <div className="min-w-0">
          <div className="mb-1.5">{status}</div>
          <h2 className="truncate text-xl font-semibold">
            <Link href={`/monitors/${monitor.id}/edit`} className="hover:underline focus-visible:underline">
              {monitor.name}
            </Link>
          </h2>
        </div>
        <div className="flex items-center gap-1">
          <Switch
            checked={isActive}
            onCheckedChange={toggleActive}
            disabled={togglePending}
            aria-label={isActive ? "Wstrzymaj obserwację" : "Wznów obserwację"}
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Więcej akcji">
                <MoreHorizontal aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href={`/monitors/${monitor.id}/edit`}>
                  <Pencil aria-hidden />
                  Edytuj
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirmOpen(true)}>
                <Trash2 aria-hidden />
                Usuń
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 px-5 py-4 text-sm">
        <div className="col-span-2">
          <dt className="text-muted-foreground">Ośrodki</dt>
          <dd className="font-medium">
            {shownCenters}
            {moreCenters > 0 ? <span className="text-muted-foreground"> i {moreCenters} więcej</span> : null}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Egzamin</dt>
          <dd className="font-medium">
            {EXAM_TYPE_LABELS[monitor.exam_type]}, kat. {categoryLabel(monitor.category)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Daty</dt>
          <dd className="font-medium">{formatDateRange(monitor.date_from, monitor.date_to)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Dni</dt>
          <dd className="font-medium">{formatWeekdays(monitor.preferred_weekdays)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Godziny</dt>
          <dd className="font-medium">{formatHours(monitor.preferred_hours_from, monitor.preferred_hours_to)}</dd>
        </div>
      </dl>

      <footer className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3">
        <div className="grid text-sm leading-snug">
          <Link href={`/slots?monitor=${monitor.id}`} className="font-semibold hover:underline">
            Znalezione: {plural(foundCount, "termin", "terminy", "terminów")}
          </Link>
          {/* Czas względny liczony w chwili renderu — serwer i przeglądarka mogą się różnić o sekundy */}
          <span className="text-muted-foreground" suppressHydrationWarning>
            {monitor.last_checked_at ? `Sprawdzono ${formatRelative(monitor.last_checked_at)}` : "Jeszcze nie sprawdzano"}
          </span>
        </div>
        <Button variant="outline" size="sm" onClick={checkNow} disabled={checkPending || expired}>
          {checkPending ? <LoaderCircle className="animate-spin" aria-hidden /> : <RefreshCw aria-hidden />}
          {checkPending ? "Sprawdzanie…" : "Sprawdź teraz"}
        </Button>
      </footer>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Usunąć obserwację „{monitor.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Usuniemy też {plural(foundCount, "znaleziony termin", "znalezione terminy", "znalezionych terminów")} z
              historii. Tej operacji nie można cofnąć. Jeśli chcesz tylko przerwać sprawdzanie, wstrzymaj obserwację.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletePending}>Anuluj</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: "destructive" })}
              disabled={deletePending}
              onClick={(event) => {
                event.preventDefault();
                remove();
              }}
            >
              {deletePending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
              Usuń obserwację
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  );
}
