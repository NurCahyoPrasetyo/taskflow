import { diffChanges } from "@/domain/entities/activity";
import { clientSnapshot } from "@/domain/entities/client";
import { ConflictError, NotFoundError } from "@/domain/errors/domain-error";
import type { ClientRepository } from "@/domain/repositories/client-repository";
import type { RequestContext } from "../../context/request-context";
import {
  updateClientSchema,
  type ClientDetailDto,
  type UpdateClientInput,
} from "../../dto/client";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";
import { toClientDetail } from "./to-client-dto";

/** Ubah isian client. Tanpa perubahan tidak ada yang ditulis maupun dicatat. */
export class UpdateClient {
  constructor(
    private readonly clients: ClientRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: UpdateClientInput,
  ): Promise<{ client: ClientDetailDto; changed: boolean }> {
    const { clientId, ...fields } = updateClientSchema.parse(input);
    ctx.require("client.manage");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      const before = await this.clients.findById(workspaceId, clientId);
      if (!before) throw new NotFoundError("client", clientId);

      const after = { ...before, ...fields };
      const changes = diffChanges(
        clientSnapshot(before),
        clientSnapshot(after),
      );
      if (Object.keys(changes).length === 0) {
        return { client: toClientDetail(before), changed: false };
      }
      if (
        changes.code &&
        (await this.clients.isCodeTaken(workspaceId, fields.code, clientId))
      ) {
        throw new ConflictError("client", "code");
      }

      await this.clients.update(workspaceId, clientId, fields);
      await this.activity.log(ctx, {
        entityType: "client",
        entityId: clientId,
        action: "updated",
        entityLabel: after.name,
        changes,
      });
      return { client: toClientDetail(after), changed: true };
    });
  }
}
