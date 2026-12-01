"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type SlotView = "upcoming" | "all";

const ALL = "all";

/** Filtry listy terminów — stan trzymany w adresie URL (da się go udostępnić i odświeżyć). */
export function SlotFilters({
  monitors,
  view,
  monitorId,
  examType,
}: {
  monitors: { id: string; name: string }[];
  view: SlotView;
  monitorId: string | null;
  examType: string | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function hrefWith(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === ALL) params.delete(key);
      else params.set(key, value);
    }
    params.delete("page"); // zmiana filtra = pierwsza strona
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  }

  const tabs: { value: SlotView; label: string }[] = [
    { value: "upcoming", label: "Nadchodzące" },
    { value: "all", label: "Cała historia" },
  ];

  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <nav aria-label="Widok" className="bg-muted inline-flex h-10 w-fit rounded-lg p-1">
        {tabs.map((tab) => (
          <Link
            key={tab.value}
            href={hrefWith({ view: tab.value === "upcoming" ? null : tab.value })}
            aria-current={view === tab.value ? "page" : undefined}
            className={cn(
              "focus-visible:ring-ring/50 inline-flex items-center rounded-md px-3 text-sm font-medium outline-none focus-visible:ring-[3px]",
              view === tab.value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-2 gap-2 sm:flex">
        <Select value={monitorId ?? ALL} onValueChange={(value) => router.push(hrefWith({ monitor: value }))}>
          <SelectTrigger className="sm:w-56" aria-label="Obserwacja">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Wszystkie obserwacje</SelectItem>
            {monitors.map((m) => (
              <SelectItem key={m.id} value={m.id}>
                {m.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={examType ?? ALL} onValueChange={(value) => router.push(hrefWith({ type: value }))}>
          <SelectTrigger className="sm:w-40" aria-label="Typ egzaminu">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Każdy egzamin</SelectItem>
            <SelectItem value="practice">Praktyka</SelectItem>
            <SelectItem value="theory">Teoria</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
