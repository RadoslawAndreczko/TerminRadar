"use client";

import { useEffect } from "react";
import { CircleAlert, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Granica błędów: pokazuje komunikat i pozwala spróbować ponownie bez przeładowania. */
export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="bg-card mx-auto flex max-w-lg flex-col items-center rounded-xl border px-6 py-12 text-center">
      <span className="bg-destructive/10 text-destructive grid size-12 place-items-center rounded-full">
        <CircleAlert className="size-6" aria-hidden />
      </span>
      <h1 className="mt-4 text-2xl font-semibold">Nie udało się wczytać strony</h1>
      <p className="text-muted-foreground mt-2 leading-relaxed">
        Sprawdź połączenie z internetem i spróbuj ponownie. Jeśli problem wraca, odśwież stronę za kilka
        minut.
      </p>
      {error.digest ? (
        <p className="text-muted-foreground mt-3 text-xs">Kod błędu: {error.digest}</p>
      ) : null}
      <Button className="mt-6" onClick={reset}>
        <RotateCw aria-hidden />
        Spróbuj ponownie
      </Button>
    </section>
  );
}
