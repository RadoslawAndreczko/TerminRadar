"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

export function PortalSessionForm({
  hasActiveSession,
}: {
  hasActiveSession: boolean;
}) {
  const [cookies, setCookies] = useState("");
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!cookies.trim()) {
      toast.error("Wklej cookies sesji");
      return;
    }

    startTransition(async () => {
      const res = await fetch("/api/portal-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cookies: cookies.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Nie udało się zapisać sesji");
        return;
      }

      toast.success("Sesja zapisana. Powiadomienia będą działać.");
      setCookies("");
      window.location.reload();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <p className="text-sm text-muted-foreground mb-2">
          Zaloguj się na info-kierowca.pl, otwórz DevTools → Application → Cookies,
          skopiuj cały nagłówek Cookie i wklej poniżej.
        </p>
        <Textarea
          value={cookies}
          onChange={(e) => setCookies(e.target.value)}
          placeholder="Wklej tutaj cookies (np. __Secure-PUDOJT=...; inne=...)"
          rows={6}
          className="font-mono text-xs"
        />
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Zapisuję…" : "Zapisz sesję"}
        </Button>
        {hasActiveSession && (
          <span className="text-sm text-green-600">Sesja aktywna</span>
        )}
      </div>
    </form>
  );
}
