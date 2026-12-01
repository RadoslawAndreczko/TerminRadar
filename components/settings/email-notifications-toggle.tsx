"use client";

import * as React from "react";
import { toast } from "sonner";

import { setEmailNotifications } from "@/app/(dashboard)/settings/actions";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export function EmailNotificationsToggle({ enabled, emailConfigured }: { enabled: boolean; emailConfigured: boolean }) {
  const [checked, setChecked] = React.useState(enabled);
  const [pending, startTransition] = React.useTransition();

  function onChange(next: boolean) {
    setChecked(next);
    startTransition(async () => {
      const result = await setEmailNotifications(next);
      if (result.ok) {
        toast.success(result.message);
      } else {
        setChecked(!next);
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="grid max-w-md gap-3">
      <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
        <div className="grid gap-1">
          <Label htmlFor="email-notifications">E-mail o nowych terminach</Label>
          <p className="text-muted-foreground text-sm">
            Jeden zbiorczy e-mail po każdym sprawdzeniu, w którym coś znajdziemy.
          </p>
        </div>
        <Switch id="email-notifications" checked={checked} onCheckedChange={onChange} disabled={pending} />
      </div>
      <p className="text-muted-foreground text-sm">Powiadomienia w aplikacji (dzwonek) są zawsze włączone.</p>
      {!emailConfigured ? (
        <p className="bg-warning/15 rounded-md px-3 py-2 text-sm text-[oklch(0.42_0.1_70)] dark:text-warning">
          Wysyłka e-maili nie jest jeszcze skonfigurowana na serwerze — na razie działają tylko powiadomienia w
          aplikacji.
        </p>
      ) : null}
    </div>
  );
}
