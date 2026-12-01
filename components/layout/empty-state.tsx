import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** Pusty stan: wyjaśnia, co tu będzie, i proponuje następny krok. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "bg-card flex flex-col items-center rounded-xl border border-dashed px-6 py-12 text-center",
        className,
      )}
    >
      <span className="bg-accent text-accent-foreground grid size-12 place-items-center rounded-full">
        <Icon className="size-6" aria-hidden />
      </span>
      <h2 className="mt-4 text-xl font-semibold">{title}</h2>
      <p className="text-muted-foreground mt-1.5 max-w-md leading-relaxed">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </section>
  );
}
