import { and, eq, isNull } from "drizzle-orm";
import type { Client } from "@/domain/entities/client";
import type { ClientRepository } from "@/domain/repositories/client-repository";
import type { Database } from "../db/client";
import { executor } from "../db/drizzle-transaction-runner";
import { client } from "../db/schema";

const columns = {
  id: client.id,
  workspaceId: client.workspaceId,
  code: client.code,
  name: client.name,
};

export class DrizzleClientRepository implements ClientRepository {
  constructor(private readonly db: Database) {}

  async create(
    input: Omit<Client, "id"> & { createdBy: string },
  ): Promise<Client> {
    const [row] = await executor(this.db)
      .insert(client)
      .values(input)
      .returning(columns);
    return row!;
  }

  async findById(workspaceId: string, id: string): Promise<Client | null> {
    const [row] = await executor(this.db)
      .select(columns)
      .from(client)
      .where(
        and(
          eq(client.workspaceId, workspaceId),
          eq(client.id, id),
          isNull(client.deletedAt),
        ),
      );
    return row ?? null;
  }

  async isCodeTaken(workspaceId: string, code: string): Promise<boolean> {
    const [row] = await executor(this.db)
      .select({ id: client.id })
      .from(client)
      .where(and(eq(client.workspaceId, workspaceId), eq(client.code, code)))
      .limit(1);
    return Boolean(row);
  }
}
