"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { NAV_ITEMS, isActivePath } from "./nav-items";

/** Nawigacja w nagłówku (od tabletu wzwyż). */
export function MainNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Główna nawigacja" className="hidden md:block">
      <ul className="flex items-center gap-1">
        {NAV_ITEMS.map((item) => {
          const active = isActivePath(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "focus-visible:ring-ring/50 relative inline-flex h-10 items-center rounded-md px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-[3px]",
                  active
                    ? "text-foreground after:bg-primary after:absolute after:inset-x-3 after:-bottom-[0.8125rem] after:h-0.5 after:rounded-full"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
