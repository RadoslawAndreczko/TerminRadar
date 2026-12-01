import Link from "next/link";

import { siteConfig } from "@/lib/config";
import { cn } from "@/lib/utils";

/**
 * Znak marki: kwadrat z literą „L” — nawiązanie do tablicy „nauka jazdy”.
 * variant="inverse" na niebieskim tle (panel logowania).
 */
export function LogoMark({
  className,
  variant = "default",
}: {
  className?: string;
  variant?: "default" | "inverse";
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "font-display grid size-8 shrink-0 place-items-center rounded-[0.4rem] text-[1.15rem] leading-none font-bold",
        variant === "default"
          ? "bg-primary text-primary-foreground"
          : "bg-brand-panel-foreground text-brand-panel",
        className,
      )}
    >
      L
    </span>
  );
}

export function Logo({
  className,
  variant = "default",
  href = "/",
}: {
  className?: string;
  variant?: "default" | "inverse";
  href?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "font-display inline-flex items-center gap-2.5 rounded-md text-lg font-semibold tracking-tight outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
        className,
      )}
    >
      <LogoMark variant={variant} />
      <span>{siteConfig.name}</span>
    </Link>
  );
}
