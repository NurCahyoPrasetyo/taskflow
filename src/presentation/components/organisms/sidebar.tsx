"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import {
  Building2,
  CalendarDays,
  ClipboardList,
  History,
  Settings,
  Sparkles,
  SquareKanban,
  Sun,
  type LucideIcon,
} from "lucide-react";
import { cn } from "cn";
import { APP_HOME_PATH } from "@/lib/routes";
import { Icon } from "../atoms/icon";

type NavItem = { href: string; label: string; icon: LucideIcon };

export const NAV_ITEMS: NavItem[] = [
  { href: APP_HOME_PATH, label: "Hari Ini", icon: Sun },
  { href: "/board", label: "Board", icon: SquareKanban },
  { href: "/calendar", label: "Kalender", icon: CalendarDays },
  { href: "/reports", label: "Laporan", icon: ClipboardList },
  { href: "/clients", label: "Client", icon: Building2 },
  { href: "/activity", label: "Aktivitas", icon: History },
  { href: "/whats-new", label: "What's New", icon: Sparkles },
  { href: "/settings", label: "Pengaturan", icon: Settings },
];

/** Menu yang sedang dibuka, termasuk sub-halamannya (misal /settings/members). */
export function activeNavHref(pathname: string): string | null {
  const item = NAV_ITEMS.find(
    ({ href }) => pathname === href || pathname.startsWith(`${href}/`),
  );
  return item?.href ?? null;
}

export function SidebarNav({ activeHref }: { activeHref?: string | null }) {
  return (
    <div className="flex h-full flex-col gap-4 p-3">
      <Link
        href={APP_HOME_PATH}
        className="px-2 pt-1 text-lg font-semibold tracking-tight"
      >
        TaskFlow
      </Link>
      <nav aria-label="Menu utama">
        <ul className="flex flex-col gap-0.5">
          {NAV_ITEMS.map(({ href, label, icon }) => {
            const active = href === activeHref;
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-9 items-center gap-2.5 rounded-lg px-2 text-sm transition-colors outline-none hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-3 focus-visible:ring-sidebar-ring/50",
                    active &&
                      "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
                  )}
                >
                  <Icon icon={icon} />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

function ActiveSidebarNav() {
  return <SidebarNav activeHref={activeNavHref(usePathname())} />;
}

/**
 * Sidebar dengan menu aktif sesuai URL. `usePathname` bisa menunda render di route
 * dengan parameter dinamis (cacheComponents), jadi dibungkus Suspense sendiri.
 */
export function Sidebar() {
  return (
    <Suspense fallback={<SidebarNav />}>
      <ActiveSidebarNav />
    </Suspense>
  );
}
