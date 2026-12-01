import {
  and,
  asc,
  count,
  eq,
  ilike,
  isNotNull,
  isNull,
  ne,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import type {
  Client,
  ClientFields,
  ClientListItem,
} from "@/domain/entities/client";
import type {
  ClientListFilter,
  ClientRepository,
} from "@/domain/repositories/client-repository";
import type { Database } from "../db/client";
import { executor } from "../db/drizzle-transaction-runner";
import { client, project } from "../db/schema";

const columns = {
  id: client.id,
  workspaceId: client.workspaceId,
  code: client.code,
  name: client.name,
  picName: client.picName,
  email: client.email,
  phone: client.phone,
  color: client.color,
  notes: client.notes,
  isActive: client.isActive,
};

/** `%`, `_`, dan `\` di kata kunci dicari apa adanya, bukan sebagai pola LIKE. */
function likePattern(search: string): string {
  return `%${search.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

export class DrizzleClientRepository implements ClientRepository {
  constructor(private readonly db: Database) {}

  async create(
    input: Partial<ClientFields> &
      Pick<ClientFields, "code" | "name"> & {
        workspaceId: string;
        createdBy: string;
      },
  ): Promise<Client> {
    const [row] = await executor(this.db)
      .insert(client)
      .values(input)
      .returning(columns);
    return row!;
  }

  private async findOne(
    workspaceId: string,
    id: string,
    deleted: SQL,
  ): Promise<Client | null> {
    const [row] = await executor(this.db)
      .select(columns)
      .from(client)
      .where(
        and(eq(client.workspaceId, workspaceId), eq(client.id, id), deleted),
      );
    return row ?? null;
  }

  findById(workspaceId: string, id: string): Promise<Client | null> {
    return this.findOne(workspaceId, id, isNull(client.deletedAt));
  }

  findDeletedById(workspaceId: string, id: string): Promise<Client | null> {
    return this.findOne(workspaceId, id, isNotNull(client.deletedAt));
  }

  async list(
    workspaceId: string,
    filter: ClientListFilter,
  ): Promise<ClientListItem[]> {
    const search = filter.search?.trim();
    const activeProjects = executor(this.db)
      .select({ clientId: project.clientId, total: count().as("total") })
      .from(project)
      .where(
        and(
          eq(project.workspaceId, workspaceId),
          eq(project.status, "active"),
          isNull(project.deletedAt),
        ),
      )
      .groupBy(project.clientId)
      .as("active_projects");

    return executor(this.db)
      .select({
        ...columns,
        activeProjectCount: sql<number>`coalesce(${activeProjects.total}, 0)::int`,
      })
      .from(client)
      .leftJoin(activeProjects, eq(activeProjects.clientId, client.id))
      .where(
        and(
          eq(client.workspaceId, workspaceId),
          isNull(client.deletedAt),
          filter.status
            ? eq(client.isActive, filter.status === "active")
            : undefined,
          search
            ? or(
                ilike(client.code, likePattern(search)),
                ilike(client.name, likePattern(search)),
                ilike(client.picName, likePattern(search)),
              )
            : undefined,
        ),
      )
      .orderBy(asc(client.name));
  }

  async isCodeTaken(
    workspaceId: string,
    code: string,
    exceptId?: string,
  ): Promise<boolean> {
    const [row] = await executor(this.db)
      .select({ id: client.id })
      .from(client)
      .where(
        and(
          eq(client.workspaceId, workspaceId),
          eq(client.code, code),
          exceptId ? ne(client.id, exceptId) : undefined,
        ),
      )
      .limit(1);
    return Boolean(row);
  }

  async update(
    workspaceId: string,
    id: string,
    changes: Partial<ClientFields & { isActive: boolean }>,
  ): Promise<void> {
    await executor(this.db)
      .update(client)
      .set(changes)
      .where(and(eq(client.workspaceId, workspaceId), eq(client.id, id)));
  }

  async countActiveProjects(
    workspaceId: string,
    clientId: string,
  ): Promise<number> {
    const [row] = await executor(this.db)
      .select({ total: count() })
      .from(project)
      .where(
        and(
          eq(project.workspaceId, workspaceId),
          eq(project.clientId, clientId),
          eq(project.status, "active"),
          isNull(project.deletedAt),
        ),
      );
    return row?.total ?? 0;
  }

  async softDelete(workspaceId: string, id: string): Promise<void> {
    await executor(this.db)
      .update(client)
      .set({ deletedAt: new Date() })
      .where(and(eq(client.workspaceId, workspaceId), eq(client.id, id)));
  }

  async restore(workspaceId: string, id: string): Promise<void> {
    await executor(this.db)
      .update(client)
      .set({ deletedAt: null })
      .where(and(eq(client.workspaceId, workspaceId), eq(client.id, id)));
  }
}
