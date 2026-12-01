import type { WorkspaceRepository } from "@/domain/repositories/workspace-repository";
import type { RequestContext } from "../../context/request-context";
import {
  renameWorkspaceSchema,
  type RenameWorkspaceInput,
} from "../../dto/workspace";
import type { TransactionRunner } from "../../ports/transaction-runner";

/** Ubah nama workspace aktif. Slug tidak ikut berubah agar tautan lama tetap jalan. */
export class RenameWorkspace {
  constructor(
    private readonly workspaces: WorkspaceRepository,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: RenameWorkspaceInput,
  ): Promise<{ name: string; changed: boolean }> {
    const { name } = renameWorkspaceSchema.parse(input);
    ctx.require("workspace.manage");

    return this.tx.run(async () => {
      if (name === ctx.workspaceName) return { name, changed: false };
      await this.workspaces.rename(ctx.workspaceId, name);
      return { name, changed: true };
    });
  }
}
