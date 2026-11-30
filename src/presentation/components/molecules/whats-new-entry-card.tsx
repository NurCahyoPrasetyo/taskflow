import { Sparkles, TrendingUp, Wrench, type LucideIcon } from "lucide-react";
import { cn } from "cn";
import type { WhatsNewEntry, WhatsNewItemType } from "@/content/whats-new";
import { Badge } from "../atoms/badge";
import { Icon } from "../atoms/icon";

type ItemStyle = { label: string; icon: LucideIcon; className: string };

export const WHATS_NEW_ITEM_STYLES: Record<WhatsNewItemType, ItemStyle> = {
  baru: {
    label: "Baru",
    icon: Sparkles,
    className: "bg-success text-success-foreground",
  },
  peningkatan: {
    label: "Peningkatan",
    icon: TrendingUp,
    className: "bg-secondary text-secondary-foreground",
  },
  perbaikan: {
    label: "Perbaikan",
    icon: Wrench,
    className: "bg-warning text-warning-foreground",
  },
};

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "long",
  timeZone: "UTC",
});

/** "2026-11-30" → "30 November 2026". */
export function formatReleaseDate(date: string): string {
  return dateFormat.format(new Date(`${date}T00:00:00Z`));
}

/** Satu versi di halaman What's New: judul, tanggal, dan daftar perubahan berlabel. */
export function WhatsNewEntryCard({ entry }: { entry: WhatsNewEntry }) {
  const headingId = `versi-${entry.version.replaceAll(".", "-")}`;
  return (
    <article
      aria-labelledby={headingId}
      className="flex flex-col gap-3 rounded-xl border p-4 md:p-5"
    >
      <header className="flex flex-col gap-0.5">
        <p className="text-xs text-muted-foreground">
          Versi {entry.version} ·{" "}
          <time dateTime={entry.date}>{formatReleaseDate(entry.date)}</time>
        </p>
        <h2 id={headingId} className="text-base font-semibold">
          {entry.title}
        </h2>
      </header>
      <ul className="flex flex-col gap-2">
        {entry.items.map((item) => {
          const style = WHATS_NEW_ITEM_STYLES[item.type];
          return (
            <li
              key={item.text}
              className="flex flex-col items-start gap-1.5 text-sm sm:flex-row sm:gap-3"
            >
              <Badge
                variant="outline"
                className={cn(
                  "mt-0.5 w-28 justify-start border-transparent",
                  style.className,
                )}
              >
                <Icon icon={style.icon} />
                {style.label}
              </Badge>
              <span>{item.text}</span>
            </li>
          );
        })}
      </ul>
    </article>
  );
}
