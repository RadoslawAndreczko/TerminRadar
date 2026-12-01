import { BellRing } from "lucide-react";

import { Logo } from "@/components/brand/logo";

/**
 * Panel marki na ekranach logowania (tylko desktop).
 * Przerywana linia to oznakowanie pasa ruchu — prowadzi przez trzy kroki
 * korzystania z aplikacji aż do powiadomienia o wolnym terminie.
 */
const STEPS = [
  "Wybierz ośrodki WORD, kategorię i typ egzaminu.",
  "Zaznacz dni i godziny, które ci pasują.",
  "Dostań e-mail, gdy zwolni się pasujący termin.",
];

export function BrandPanel() {
  return (
    <aside className="bg-brand-panel text-brand-panel-foreground relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
      <Logo variant="inverse" />

      <div className="max-w-md">
        <h2 className="font-display text-[2.75rem] leading-[1.05] font-semibold text-balance xl:text-5xl">
          Przestań odświeżać stronę z&nbsp;terminami.
        </h2>
        <p className="mt-5 max-w-sm text-lg leading-relaxed text-white/80">
          Powiedz nam, jakiego egzaminu szukasz. Resztą zajmie się TerminRadar.
        </p>

        {/* Droga: przerywana linia z przystankami */}
        <ol className="relative mt-12 space-y-10 pl-10">
          <span
            aria-hidden
            className="absolute top-1 bottom-1 left-[0.6875rem] w-[3px] bg-[repeating-linear-gradient(to_bottom,rgb(255_255_255/0.85)_0_9px,transparent_9px_17px)]"
          />
          {STEPS.map((step, index) => (
            <li key={step} className="relative text-base leading-snug">
              <span
                aria-hidden
                className="bg-brand-panel font-display absolute top-[-0.125rem] -left-10 grid size-[1.625rem] place-items-center rounded-full border-2 border-white text-sm font-bold"
              >
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>

        {/* Podgląd powiadomienia — to, na co czeka kursant */}
        <div className="text-foreground mt-10 flex max-w-sm gap-3 rounded-lg bg-white p-4 shadow-[0_18px_40px_-12px_rgb(0_0_0/0.45)]">
          <span className="bg-success/15 text-success grid size-9 shrink-0 place-items-center rounded-full">
            <BellRing className="size-[1.1rem]" aria-hidden />
          </span>
          <div className="min-w-0 text-sm">
            <p className="font-semibold">Jest wolny termin</p>
            <p className="text-muted-foreground mt-0.5 leading-snug">
              Egzamin praktyczny, kat. B — WORD Kraków, czwartek 11 grudnia, 9:40
            </p>
          </div>
        </div>
      </div>

      <p className="text-sm text-white/60">
        Niezależna aplikacja — nie jest powiązana z WORD ani z portalem zapisów.
      </p>
    </aside>
  );
}
