import type { Metadata } from "next";
import Link from "next/link";
import { Bell } from "lucide-react";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { MarkAllReadButton } from "@/components/notifications/mark-all-read-button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/server";
import { formatRelative } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Powiadomienia" };

export default async function NotificationsPage() {
  const supabase = await createClient();
  const { data: notifications, error } = await supabase
    .from("notifications")
    .select("id, title, message, is_read, created_at")
    .eq("type", "in_app")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new Error("Nie udało się pobrać powiadomień.");

  const list = notifications ?? [];
  const unread = list.filter((n) => !n.is_read).length;
  const now = new Date();

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Powiadomienia"
        description="Ostatnie 100 powiadomień o znalezionych terminach."
        actions={unread > 0 ? <MarkAllReadButton /> : null}
      />

      {list.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="Brak powiadomień"
          description="Gdy znajdziemy termin pasujący do twojej obserwacji, powiadomienie pojawi się tutaj i w dzwonku na górze strony."
          action={
            <Button asChild variant="outline">
              <Link href="/monitors">Sprawdź obserwacje</Link>
            </Button>
          }
        />
      ) : (
        <ul className="bg-card divide-y rounded-xl border">
          {list.map((n) => (
            <li key={n.id} className="flex gap-3 px-4 py-4 sm:px-5">
              <span
                aria-hidden
                className={cn("mt-2 size-2 shrink-0 rounded-full", n.is_read ? "bg-border" : "bg-success")}
              />
              <div className="min-w-0">
                <p className={cn(!n.is_read && "font-semibold")}>
                  {n.title}
                  {!n.is_read ? <span className="sr-only"> (nieprzeczytane)</span> : null}
                </p>
                <p className="text-muted-foreground text-sm">{n.message}</p>
                <p className="text-muted-foreground mt-1 text-xs">{formatRelative(n.created_at, now)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
