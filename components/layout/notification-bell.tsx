"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";

import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/app/(dashboard)/notifications/actions";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { formatRelative } from "@/lib/utils/format";

export type BellNotification = {
  id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
};

/** Dzwonek w nagłówku: licznik nieprzeczytanych + ostatnie powiadomienia. */
export function NotificationBell({
  unreadCount,
  notifications,
}: {
  unreadCount: number;
  notifications: BellNotification[];
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [pending, startTransition] = React.useTransition();

  function openNotification(notification: BellNotification) {
    setOpen(false);
    if (!notification.is_read) {
      startTransition(async () => {
        await markNotificationRead(notification.id);
      });
    }
    router.push("/slots");
  }

  function markAll() {
    startTransition(async () => {
      const result = await markAllNotificationsRead();
      if (!result.ok) toast.error(result.error);
    });
  }

  const label =
    unreadCount > 0 ? `Powiadomienia, nieprzeczytane: ${unreadCount}` : "Powiadomienia";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={label}>
          <Bell className="size-5" aria-hidden />
          {unreadCount > 0 ? (
            <span className="bg-success text-success-foreground absolute top-1 right-1 grid min-w-[1.125rem] place-items-center rounded-full px-1 text-[0.65rem] leading-[1.125rem] font-bold tabular-nums">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(24rem,calc(100vw-2rem))] p-0">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <p className="font-display text-base font-semibold">Powiadomienia</p>
          {unreadCount > 0 ? (
            <Button variant="ghost" size="sm" onClick={markAll} disabled={pending}>
              <CheckCheck aria-hidden />
              Oznacz jako przeczytane
            </Button>
          ) : null}
        </div>

        {notifications.length === 0 ? (
          <p className="text-muted-foreground px-4 py-8 text-center text-sm">
            Gdy znajdziemy pasujący termin, zobaczysz go tutaj.
          </p>
        ) : (
          <ul className="max-h-[22rem] overflow-y-auto">
            {notifications.map((notification) => (
              <li key={notification.id} className="border-b last:border-b-0">
                <button
                  type="button"
                  onClick={() => openNotification(notification)}
                  className="hover:bg-accent focus-visible:bg-accent flex w-full gap-3 px-4 py-3 text-left outline-none"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "mt-1.5 size-2 shrink-0 rounded-full",
                      notification.is_read ? "bg-transparent" : "bg-success",
                    )}
                  />
                  <span className="min-w-0">
                    <span className={cn("block text-sm", !notification.is_read && "font-semibold")}>
                      {notification.title}
                    </span>
                    <span className="text-muted-foreground block text-sm leading-snug">
                      {notification.message}
                    </span>
                    <span className="text-muted-foreground mt-1 block text-xs">
                      {formatRelative(notification.created_at)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="border-t p-2">
          <Button asChild variant="ghost" className="w-full" onClick={() => setOpen(false)}>
            <Link href="/notifications">Wszystkie powiadomienia</Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
