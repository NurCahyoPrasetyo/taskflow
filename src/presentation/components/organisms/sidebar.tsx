"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import {
  Building2,
  CalendarDays,
  ClipboardList,
  FolderKanban,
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

export const WHATS_NEW_HREF = "/whats-new";

export const NAV_ITEMS: NavItem[] = [
  { href: APP_HOME_PATH, label: "Hari Ini", icon: Sun },
  { href: "/projects", label: "Project", icon: FolderKanban },
  { href: "/board", label: "Board", icon: SquareKanban },
  { href: "/calendar", label: "Kalender", icon: CalendarDays },
  { href: "/reports", label: "Laporan", icon: ClipboardList },
  { href: "/clients", label: "Client", icon: Building2 },
  { href: "/activity", label: "Aktivitas", icon: History },
  { href: WHATS_NEW_HREF, label: "What's New", icon: Sparkles },
  { href: "/settings", label: "Pengaturan", icon: Settings },
];

/** Menu yang sedang dibuka, termasuk sub-halamannya (misal /settings/members). */
export function activeNavHref(pathname: string): string | null {
  const item = NAV_ITEMS.find(
    ({ href }) => pathname === href || pathname.startsWith(`${href}/`),
  );
  return item?.href ?? null;
}

type SidebarProps = {
  /** Ada pembaruan What's New yang belum dibuka: tampilkan titik di menunya. */
  hasUnseenWhatsNew?: boolean;
  /** Nama workspace aktif di bawah logo; kosong selama masih dimuat. */
  workspaceName?: string;
};

export function SidebarNav({
  activeHref,
  hasUnseenWhatsNew = false,
  workspaceName,
}: SidebarProps & { activeHref?: string | null }) {
  return (
    <div className="flex h-full flex-col gap-4 p-3">
      <div className="flex flex-col px-2 pt-1">
        <Link
          href={APP_HOME_PATH}
          className="text-lg font-semibold tracking-tight"
        >
          TaskFlow
        </Link>
        {workspaceName ? (
          <p
            data-testid="workspace-name"
            className="truncate text-xs text-muted-foreground"
          >
            {workspaceName}
          </p>
        ) : null}
      </div>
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
                  {href === WHATS_NEW_HREF && hasUnseenWhatsNew ? (
                    <span
                      data-testid="whats-new-badge"
                      className="ml-auto size-2 rounded-full bg-destructive"
                    >
                      <span className="sr-only">{" (ada yang baru)"}</span>
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

function ActiveSidebarNav(props: SidebarProps) {
  return <SidebarNav {...props} activeHref={activeNavHref(usePathname())} />;
}

/**
 * Sidebar dengan menu aktif sesuai URL. `usePathname` bisa menunda render di route
 * dengan parameter dinamis (cacheComponents), jadi dibungkus Suspense sendiri.
 */
export function Sidebar(props: SidebarProps) {
  return (
    <Suspense fallback={<SidebarNav {...props} />}>
      <ActiveSidebarNav {...props} />
    </Suspense>
  );
}
