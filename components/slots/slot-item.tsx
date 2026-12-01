import { ExternalLink } from "lucide-react";

import { DeleteSlotButton } from "@/components/slots/delete-slot-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BOOKING_PORTAL_URL, EXAM_TYPE_LABELS, categoryLabel } from "@/lib/constants/exam";
import { cn } from "@/lib/utils";
import { APP_TIME_ZONE } from "@/lib/utils/dates";
import { formatExamTime, formatRelative } from "@/lib/utils/format";
import type { ExamType, Json } from "@/types/database";

export type SlotListItem = {
  id: string;
  organization_name: string;
  exam_type: ExamType;
  exam_datetime: string;
  category: string;
  raw_data: Json | null;
  created_at: string;
  monitors: { name: string } | null;
};

const dayFormatter = new Intl.DateTimeFormat("pl-PL", { timeZone: APP_TIME_ZONE, day: "numeric" });
const monthFormatter = new Intl.DateTimeFormat("pl-PL", { timeZone: APP_TIME_ZONE, month: "short" });
const weekdayFormatter = new Intl.DateTimeFormat("pl-PL", { timeZone: APP_TIME_ZONE, weekday: "long" });
const fullDateFormatter = new Intl.DateTimeFormat("pl-PL", {
  timeZone: APP_TIME_ZONE,
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function isTestData(raw: Json | null) {
  return typeof raw === "object" && raw !== null && !Array.isArray(raw) && raw.source === "mock";
}

/** Jeden znaleziony termin: kartka z datą + szczegóły + akcje. */
export function SlotItem({ slot, now, showMonitor = true }: { slot: SlotListItem; now: Date; showMonitor?: boolean }) {
  const date = new Date(slot.exam_datetime);
  const isPast = date <= now;
  const isNew = now.getTime() - new Date(slot.created_at).getTime() < 24 * 3600 * 1000;
  const label = `${EXAM_TYPE_LABELS[slot.exam_type]} ${categoryLabel(slot.category)}, ${slot.organization_name}, ${fullDateFormatter.format(date)} ${formatExamTime(slot.exam_datetime)}`;

  return (
    <li className={cn("flex items-center gap-4 px-4 py-4 sm:px-5", isPast && "opacity-60")}>
      <time
        dateTime={slot.exam_datetime}
        className={cn(
          "grid w-16 shrink-0 place-items-center rounded-lg border py-2 text-center",
          isPast ? "bg-muted" : "bg-accent border-primary/20",
        )}
        aria-label={fullDateFormatter.format(date)}
      >
        <span className="text-muted-foreground text-xs leading-none font-medium" aria-hidden>
          {monthFormatter.format(date).replace(".", "")}
        </span>
        <span className="font-display text-2xl leading-tight font-semibold tabular-nums" aria-hidden>
          {dayFormatter.format(date)}
        </span>
        <span className="text-primary text-xs leading-none font-semibold tabular-nums" aria-hidden>
          {formatExamTime(slot.exam_datetime)}
        </span>
      </time>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className="font-semibold">
            {EXAM_TYPE_LABELS[slot.exam_type]}, kat. {categoryLabel(slot.category)}
          </p>
          {isNew && !isPast ? <Badge variant="success">Nowy</Badge> : null}
          {isPast ? <Badge variant="secondary">Minął</Badge> : null}
          {isTestData(slot.raw_data) ? <Badge variant="warning">Testowy</Badge> : null}
        </div>
        <p className="text-sm">
          {slot.organization_name}
          <span className="text-muted-foreground">, {weekdayFormatter.format(date)}</span>
        </p>
        <p className="text-muted-foreground mt-0.5 truncate text-xs">
          {showMonitor && slot.monitors?.name ? `${slot.monitors.name}, ` : ""}
          znaleziono {formatRelative(slot.created_at, now)}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {!isPast ? (
          <>
            <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex">
              <a href={BOOKING_PORTAL_URL} target="_blank" rel="noopener noreferrer">
                Zarezerwuj
                <ExternalLink aria-hidden />
                <span className="sr-only">(otwiera portal zapisów w nowej karcie)</span>
              </a>
            </Button>
            <Button asChild variant="ghost" size="icon" className="sm:hidden">
              <a
                href={BOOKING_PORTAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Zarezerwuj w portalu zapisów (nowa karta)"
              >
                <ExternalLink aria-hidden />
              </a>
            </Button>
          </>
        ) : null}
        <DeleteSlotButton id={slot.id} label={label} />
      </div>
    </li>
  );
}
