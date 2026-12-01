import type { ClientRepository } from "@/domain/repositories/client-repository";
import type { RequestContext } from "../../context/request-context";
import {
  listClientsSchema,
  type ClientListDto,
  type ListClientsInput,
} from "../../dto/client";
import { toClientDetail } from "./to-client-dto";

/** Tabel client: semua anggota boleh melihat; ubah hanya dengan `client.manage`. */
export class ListClients {
  constructor(private readonly clients: ClientRepository) {}

  async execute(
    ctx: RequestContext,
    input: ListClientsInput = {},
  ): Promise<ClientListDto> {
    const filter = listClientsSchema.parse(input);
    const clients = await this.clients.list(ctx.workspaceId, filter);
    return {
      clients: clients.map((client) => ({
        ...toClientDetail(client),
        activeProjectCount: client.activeProjectCount,
      })),
      filter,
      canManage: ctx.can("client.manage"),
    };
  }
}
