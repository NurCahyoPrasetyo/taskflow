import type { ReactNode } from "react";
import { Inbox, type LucideIcon } from "lucide-react";
import { cn } from "cn";
import { Icon } from "../atoms/icon";

type EmptyStateProps = {
  title: string;
  description?: string;
  icon?: LucideIcon;
  /** Tombol atau link ajakan, misal "Tambah tugas". */
  action?: ReactNode;
  className?: string;
};

export function EmptyState({
  title,
  description,
  icon = Inbox,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-12 text-center",
        className,
      )}
    >
      <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon icon={icon} className="size-5" />
      </div>
      <div className="flex max-w-sm flex-col gap-1">
        <h2 className="text-base font-medium">{title}</h2>
        {description ? (
          <p className="text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
