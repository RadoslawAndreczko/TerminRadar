import { CalendarCheck, LayoutDashboard, Radar, Settings, type LucideIcon } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

/** Główna nawigacja części dla zalogowanych. */
export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Pulpit", icon: LayoutDashboard },
  { href: "/monitors", label: "Obserwacje", icon: Radar },
  { href: "/slots", label: "Terminy", icon: CalendarCheck },
  { href: "/settings", label: "Ustawienia", icon: Settings },
];

export function isActivePath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
