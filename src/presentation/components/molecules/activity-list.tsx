import {
  Archive,
  ArrowRightLeft,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  UserX,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import type { ActivityItemDto } from "@/application/dto/activity";
import type { ActivityAction } from "@/domain/entities/activity";
import { Icon } from "../atoms/icon";

const ACTION_ICONS: Record<ActivityAction, LucideIcon> = {
  created: Plus,
  updated: Pencil,
  deleted: Trash2,
  restored: RotateCcw,
  status_changed: ArrowRightLeft,
  logged_in: LogIn,
  logged_out: LogOut,
  revoked: XCircle,
  joined: UserPlus,
  deactivated: UserX,
  activated: UserCheck,
  archived: Archive,
  member_added: UserPlus,
  member_removed: UserMinus,
};

const TIME_ZONE = "Asia/Jakarta";
// en-CA menghasilkan YYYY-MM-DD, dipakai sebagai kunci hari.
const dayKeyFormat = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE });
const dayFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "full",
  timeZone: TIME_ZONE,
});
const timeFormat = new Intl.DateTimeFormat("id-ID", {
  timeStyle: "short",
  timeZone: TIME_ZONE,
});

/** "2026-12-01T02:15:00Z" → "09.15" (WIB). */
export function formatActivityTime(iso: string): string {
  return timeFormat.format(new Date(iso));
}

/** Kelompokkan per hari (WIB), urutan mengikuti `items` (terbaru di atas). */
export function groupActivityByDay(items: ActivityItemDto[]) {
  const groups: { key: string; label: string; items: ActivityItemDto[] }[] = [];
  for (const item of items) {
    const date = new Date(item.createdAt);
    const key = dayKeyFormat.format(date);
    let group = groups.at(-1);
    if (group?.key !== key) {
      group = { key, label: dayFormat.format(date), items: [] };
      groups.push(group);
    }
    group.items.push(item);
  }
  return groups;
}

type ActivityListProps = {
  items: ActivityItemDto[];
  /** Awalan id judul per hari agar unik bila ada dua daftar di satu halaman. */
  idPrefix?: string;
};

/** Daftar log aktivitas per hari: ikon aksi, kalimat ringkasan, dan jam (WIB). */
export function ActivityList({
  items,
  idPrefix = "aktivitas",
}: ActivityListProps) {
  return (
    <div className="flex flex-col gap-6">
      {groupActivityByDay(items).map((group) => {
        const headingId = `${idPrefix}-${group.key}`;
        return (
          <section
            key={group.key}
            aria-labelledby={headingId}
            className="flex flex-col gap-2"
          >
            <h3
              id={headingId}
              className="text-xs font-medium text-muted-foreground"
            >
              {group.label}
            </h3>
            <ul className="flex flex-col divide-y rounded-xl border">
              {group.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start gap-3 px-3 py-2.5 text-sm md:px-4"
                >
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <Icon
                      icon={ACTION_ICONS[item.action]}
                      className="size-3.5"
                    />
                  </span>
                  <p className="min-w-0 flex-1 break-words">{item.summary}</p>
                  <time
                    dateTime={item.createdAt}
                    className="shrink-0 text-xs text-muted-foreground tabular-nums"
                  >
                    {formatActivityTime(item.createdAt)}
                  </time>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
