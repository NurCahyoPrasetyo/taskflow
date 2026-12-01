import { diffChanges } from "@/domain/entities/activity";
import { clientSnapshot } from "@/domain/entities/client";
import { ConflictError } from "@/domain/errors/domain-error";
import type { ClientRepository } from "@/domain/repositories/client-repository";
import {
  clientCodeCandidate,
  clientCodeFromName,
} from "@/domain/value-objects/client-code";
import type { RequestContext } from "../../context/request-context";
import {
  createClientSchema,
  type ClientDto,
  type CreateClientInput,
} from "../../dto/client";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";
import { findAvailable } from "../shared/find-available";

/**
 * Tambah client di workspace aktif (onboarding dan halaman Client). Kode yang diketik
 * pengguna harus belum dipakai; kode kosong dibuat dari nama dan diberi angka bila bentrok.
 */
export class CreateClient {
  constructor(
    private readonly clients: ClientRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: CreateClientInput,
  ): Promise<ClientDto> {
    const { code: typedCode, ...fields } = createClientSchema.parse(input);
    ctx.require("client.manage");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      const isTaken = (code: string) =>
        this.clients.isCodeTaken(workspaceId, code);
      let code = typedCode;
      if (code) {
        if (await isTaken(code)) throw new ConflictError("client", "code");
      } else {
        const base = clientCodeFromName(fields.name);
        code = await findAvailable(
          (attempt) => clientCodeCandidate(base, attempt),
          isTaken,
        );
      }

      const client = await this.clients.create({
        ...fields,
        workspaceId,
        code,
        createdBy: ctx.user.id,
      });
      await this.activity.log(ctx, {
        entityType: "client",
        entityId: client.id,
        action: "created",
        entityLabel: client.name,
        changes: diffChanges({}, clientSnapshot(client)),
      });
      return { id: client.id, code: client.code, name: client.name };
    });
  }
}
