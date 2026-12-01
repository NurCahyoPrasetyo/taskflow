import type { Client } from "@/domain/entities/client";
import type { ClientDetailDto } from "../../dto/client";

export function toClientDetail(client: Client): ClientDetailDto {
  return {
    id: client.id,
    code: client.code,
    name: client.name,
    picName: client.picName,
    email: client.email,
    phone: client.phone,
    color: client.color,
    notes: client.notes,
    isActive: client.isActive,
  };
}
