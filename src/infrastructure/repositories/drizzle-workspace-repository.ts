import { eq } from "drizzle-orm";
import type { Workspace } from "@/domain/entities/workspace";
import type { WorkspaceRepository } from "@/domain/repositories/workspace-repository";
import type { Database } from "../db/client";
import { executor } from "../db/drizzle-transaction-runner";
import { workspace } from "../db/schema";

const columns = {
  id: workspace.id,
  name: workspace.name,
  slug: workspace.slug,
  ownerId: workspace.ownerId,
};

export class DrizzleWorkspaceRepository implements WorkspaceRepository {
  constructor(private readonly db: Database) {}

  async create(input: Omit<Workspace, "id">): Promise<Workspace | null> {
    // DO NOTHING (bukan error) agar transaksi tetap bisa lanjut mencoba slug lain.
    const [row] = await executor(this.db)
      .insert(workspace)
      .values(input)
      .onConflictDoNothing({ target: workspace.slug })
      .returning(columns);
    return row ?? null;
  }

  async findById(id: string): Promise<Workspace | null> {
    const [row] = await executor(this.db)
      .select(columns)
      .from(workspace)
      .where(eq(workspace.id, id));
    return row ?? null;
  }

  async isSlugTaken(slug: string): Promise<boolean> {
    const [row] = await executor(this.db)
      .select({ id: workspace.id })
      .from(workspace)
      .where(eq(workspace.slug, slug))
      .limit(1);
    return Boolean(row);
  }

  async rename(id: string, name: string): Promise<void> {
    await executor(this.db)
      .update(workspace)
      .set({ name })
      .where(eq(workspace.id, id));
  }
}
