import { cn } from "@/lib/utils";

/** Sekcja ustawień: opis po lewej (desktop), treść po prawej. */
export function SettingsSection({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("grid gap-4 border-b py-8 first:pt-0 last:border-b-0 md:grid-cols-[16rem_1fr] md:gap-10", className)}>
      <div>
        <h2 className="text-xl font-semibold">{title}</h2>
        {description ? <p className="text-muted-foreground mt-1 text-sm leading-relaxed">{description}</p> : null}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
