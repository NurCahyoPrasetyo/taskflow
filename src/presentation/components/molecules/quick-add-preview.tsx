import { CalendarDays, FolderOpen, Tag, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { Priority } from "@/domain/value-objects/priority";
import { Badge } from "../atoms/badge";
import { Icon } from "../atoms/icon";
import { ClientCodeBadge } from "./client-code-badge";
import { formatDueDate } from "./due-date-text";
import { LabelBadge } from "./label-badge";
import { PriorityBadge } from "./priority-badge";

export type QuickAddPreviewLabel = {
  name: string;
  color: string | null;
  /** `new` = dibuat saat disimpan, `skipped` = belum ada dan tidak dipasang. */
  state: "existing" | "new" | "skipped";
};

export type QuickAddPreviewProps = {
  title: string;
  project: {
    name: string;
    clientCode: string;
    clientColor: string | null;
  } | null;
  priority: Priority | null;
  labels: QuickAddPreviewLabel[];
  dueDate: string | null;
};

function Row({
  icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Icon icon={icon} className="size-3.5 text-muted-foreground" />
      <span className="sr-only">{label}:</span>
      {children}
    </div>
  );
}

/** Pratinjau hasil quick add sebelum disimpan: judul, project, prioritas, label, tenggat. */
export function QuickAddPreview({
  title,
  project,
  priority,
  labels,
  dueDate,
}: QuickAddPreviewProps) {
  return (
    <div
      className="flex flex-col gap-2 text-sm"
      data-testid="quick-add-preview"
    >
      <p className="font-medium break-words">
        {title || (
          <span className="text-muted-foreground">
            Judul tugas belum ditulis
          </span>
        )}
      </p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <Row icon={FolderOpen} label="Project">
          {project ? (
            <span className="inline-flex items-center gap-1.5">
              <ClientCodeBadge
                code={project.clientCode}
                color={project.clientColor}
              />
              {project.name}
            </span>
          ) : (
            <span className="text-muted-foreground">Project belum dipilih</span>
          )}
        </Row>
        {priority !== null ? <PriorityBadge priority={priority} /> : null}
        {dueDate ? (
          <Row icon={CalendarDays} label="Tenggat">
            <Badge variant="outline" className="font-normal">
              <time dateTime={dueDate}>{formatDueDate(dueDate)}</time>
            </Badge>
          </Row>
        ) : null}
        {labels.length > 0 ? (
          <Row icon={Tag} label="Label">
            {labels.map((label) =>
              label.state === "existing" ? (
                <LabelBadge
                  key={label.name}
                  name={label.name}
                  color={label.color}
                />
              ) : (
                <Badge
                  key={label.name}
                  variant="outline"
                  className="border-dashed font-normal"
                >
                  {label.name}
                  <span className="text-muted-foreground">
                    {label.state === "new"
                      ? "(label baru)"
                      : "(belum ada, dilewati)"}
                  </span>
                </Badge>
              ),
            )}
          </Row>
        ) : null}
      </div>
    </div>
  );
}
