import {
  CircleCheck,
  CircleDashed,
  CircleDot,
  CirclePause,
  CircleX,
  type LucideIcon,
} from "lucide-react";
import { cn } from "cn";
import type { TaskStatus } from "@/domain/value-objects/task-status";
import { Badge } from "../atoms/badge";
import { Icon } from "../atoms/icon";

type StatusStyle = { label: string; icon: LucideIcon; className: string };

/** Label status dalam bahasa sehari-hari (PRD: Belum mulai … Dibatalkan). */
export const STATUS_STYLES: Record<TaskStatus, StatusStyle> = {
  todo: {
    label: "Belum mulai",
    icon: CircleDashed,
    className: "border-border bg-background text-foreground",
  },
  in_progress: {
    label: "Dikerjakan",
    icon: CircleDot,
    className: "bg-secondary text-secondary-foreground",
  },
  blocked: {
    label: "Tertahan",
    icon: CirclePause,
    className: "bg-warning text-warning-foreground",
  },
  done: {
    label: "Selesai",
    icon: CircleCheck,
    className: "bg-success text-success-foreground",
  },
  dropped: {
    label: "Dibatalkan",
    icon: CircleX,
    className: "bg-muted text-muted-foreground",
  },
};

export function StatusPill({
  status,
  className,
}: {
  status: TaskStatus;
  className?: string;
}) {
  const style = STATUS_STYLES[status];
  return (
    <Badge
      variant="outline"
      data-status={status}
      className={cn("border-transparent", style.className, className)}
    >
      <Icon icon={style.icon} />
      {style.label}
    </Badge>
  );
}
