import { diffChanges } from "@/domain/entities/activity";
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
 * Tambah client di workspace aktif. Kode yang diketik pengguna harus belum dipakai;
 * kode kosong dibuat dari nama dan diberi angka bila bentrok. Halaman Client lengkap di T-10.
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
    const data = createClientSchema.parse(input);
    ctx.require("client.manage");
    const { workspaceId } = ctx;

    return this.tx.run(async () => {
      const isTaken = (code: string) =>
        this.clients.isCodeTaken(workspaceId, code);
      let code = data.code;
      if (code) {
        if (await isTaken(code)) throw new ConflictError("client", "code");
      } else {
        const base = clientCodeFromName(data.name);
        code = await findAvailable(
          (attempt) => clientCodeCandidate(base, attempt),
          isTaken,
        );
      }

      const client = await this.clients.create({
        workspaceId,
        code,
        name: data.name,
        createdBy: ctx.user.id,
      });
      await this.activity.log(ctx, {
        entityType: "client",
        entityId: client.id,
        action: "created",
        entityLabel: client.name,
        changes: diffChanges({}, { code: client.code, name: client.name }),
      });
      return { id: client.id, code: client.code, name: client.name };
    });
  }
}
