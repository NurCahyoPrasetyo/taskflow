import type { ProjectStatus } from "@/domain/value-objects/project-status";
import { Badge } from "../atoms/badge";

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  active: "Aktif",
  archived: "Diarsipkan",
};

/** Status project: aktif atau diarsipkan. */
export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  return (
    <Badge variant={status === "active" ? "secondary" : "outline"}>
      {PROJECT_STATUS_LABELS[status]}
    </Badge>
  );
}
