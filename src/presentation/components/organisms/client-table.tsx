import Link from "next/link";
import type { ClientListItemDto } from "@/application/dto/client";
import { clientPath } from "@/lib/routes";
import { Badge } from "../atoms/badge";
import { Button } from "../atoms/button";
import { ClientCodeBadge } from "../molecules/client-code-badge";
import { ClientFormSheet } from "./client-form-sheet";

type ClientTableProps = {
  clients: ClientListItemDto[];
  /** Tombol Ubah hanya untuk `client.manage`; tetap dicek ulang di server. */
  canManage: boolean;
};

/** Tabel client: kode, nama, PIC, kontak, jumlah project aktif, status. */
export function ClientTable({ clients, canManage }: ClientTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full text-sm">
        <caption className="sr-only">Daftar client</caption>
        <thead className="border-b bg-muted/50 text-left text-muted-foreground">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">
              Kode
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Nama
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              PIC
            </th>
            <th
              scope="col"
              className="hidden px-3 py-2 font-medium md:table-cell"
            >
              Kontak
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Project aktif
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Status
            </th>
            {canManage ? (
              <th scope="col" className="px-3 py-2">
                <span className="sr-only">Aksi</span>
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {clients.map((client) => (
            <tr key={client.id} className="border-b last:border-b-0">
              <td className="px-3 py-2">
                <ClientCodeBadge code={client.code} color={client.color} />
              </td>
              <td className="px-3 py-2 font-medium">
                <Link
                  href={clientPath(client.id)}
                  className="underline-offset-4 hover:underline"
                >
                  {client.name}
                </Link>
              </td>
              <td className="px-3 py-2">{client.picName ?? "—"}</td>
              <td className="hidden px-3 py-2 text-muted-foreground md:table-cell">
                {[client.email, client.phone].filter(Boolean).join(" · ") ||
                  "—"}
              </td>
              <td className="px-3 py-2">{client.activeProjectCount}</td>
              <td className="px-3 py-2">
                {client.isActive ? (
                  <Badge variant="secondary">Aktif</Badge>
                ) : (
                  <Badge variant="destructive">Nonaktif</Badge>
                )}
              </td>
              {canManage ? (
                <td className="px-3 py-2 text-right">
                  <ClientFormSheet
                    client={client}
                    trigger={
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Ubah ${client.name}`}
                      >
                        Ubah
                      </Button>
                    }
                  />
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
