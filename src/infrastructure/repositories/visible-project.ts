import { and, eq, exists, isNotNull, isNull, type SQL } from "drizzle-orm";
import type { ProjectVisibility } from "@/domain/entities/project";
import type { Database } from "../db/client";
import { executor } from "../db/drizzle-transaction-runner";
import { project, projectMember } from "../db/schema";

/**
 * Syarat baris `project` terlihat: di workspace ini, belum dihapus (atau sudah, bila `deleted`),
 * dan, tanpa `project.view_all`, user tercatat sebagai project member. Dipakai query project
 * dan query tugas (lewat join ke project).
 */
export function visibleProject(
  db: Database,
  workspaceId: string,
  visibility: ProjectVisibility,
  deleted = false,
): SQL | undefined {
  return and(
    eq(project.workspaceId, workspaceId),
    deleted ? isNotNull(project.deletedAt) : isNull(project.deletedAt),
    visibility.scope === "member"
      ? exists(
          executor(db)
            .select({ projectId: projectMember.projectId })
            .from(projectMember)
            .where(
              and(
                eq(projectMember.projectId, project.id),
                eq(projectMember.userId, visibility.userId),
              ),
            ),
        )
      : undefined,
  );
}
