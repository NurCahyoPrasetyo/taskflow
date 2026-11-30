import {
  ChevronsDown,
  ChevronsUp,
  ChevronUp,
  Equal,
  ChevronDown,
  type LucideIcon,
} from "lucide-react";
import { cn } from "cn";
import type { Priority } from "@/domain/value-objects/priority";
import { Badge } from "../atoms/badge";
import { Icon } from "../atoms/icon";

type PriorityStyle = { label: string; icon: LucideIcon; className: string };

/** P0 paling mendesak; warna merah hanya untuk P0 dan selalu disertai teks. */
export const PRIORITY_STYLES: Record<Priority, PriorityStyle> = {
  0: {
    label: "Mendesak",
    icon: ChevronsUp,
    className: "bg-danger text-danger-foreground",
  },
  1: {
    label: "Tinggi",
    icon: ChevronUp,
    className: "bg-warning text-warning-foreground",
  },
  2: {
    label: "Sedang",
    icon: Equal,
    className: "bg-secondary text-secondary-foreground",
  },
  3: {
    label: "Rendah",
    icon: ChevronDown,
    className: "bg-muted text-muted-foreground",
  },
  4: {
    label: "Sangat rendah",
    icon: ChevronsDown,
    className: "bg-muted text-muted-foreground",
  },
};

export function PriorityBadge({
  priority,
  className,
}: {
  priority: Priority;
  className?: string;
}) {
  const style = PRIORITY_STYLES[priority];
  return (
    <Badge
      variant="outline"
      data-priority={priority}
      className={cn("border-transparent", style.className, className)}
    >
      <Icon icon={style.icon} />
      <span className="font-semibold">P{priority}</span>
      {style.label}
    </Badge>
  );
}
