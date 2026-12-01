import type { Metadata } from "next";
import { Building2 } from "lucide-react";
import { Suspense } from "react";
import { listClients } from "@/lib/container";
import { getRequestContext } from "@/lib/request-context";
import { CLIENTS_PATH } from "@/lib/routes";
import { Button } from "@/presentation/components/atoms/button";
import { Spinner } from "@/presentation/components/atoms/spinner";
import { ClientFilters } from "@/presentation/components/molecules/client-filters";
import { EmptyState } from "@/presentation/components/molecules/empty-state";
import { ClientFormSheet } from "@/presentation/components/organisms/client-form-sheet";
import { ClientTable } from "@/presentation/components/organisms/client-table";
import { PageLayout } from "@/presentation/components/templates/page-layout";

export const metadata: Metadata = { title: "Client · TaskFlow" };

type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

async function ClientResults({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [ctx, params] = await Promise.all([getRequestContext(), searchParams]);
  const { clients, filter, canManage } = await listClients().execute(ctx, {
    search: first(params.search),
    status: first(params.status),
  });
  const filtered = Boolean(filter.search || filter.status);
  const addButton = canManage ? (
    <ClientFormSheet trigger={<Button>Tambah client</Button>} />
  ) : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <ClientFilters action={CLIENTS_PATH} values={filter} />
        {addButton}
      </div>
      {canManage ? null : (
        <p className="text-sm text-muted-foreground">
          Hanya anggota dengan akses &ldquo;Kelola data client&rdquo; yang bisa
          menambah dan mengubah client.
        </p>
      )}
      {clients.length > 0 ? (
        <ClientTable clients={clients} canManage={canManage} />
      ) : (
        <EmptyState
          icon={Building2}
          title={filtered ? "Tidak ada yang cocok" : "Belum ada client"}
          description={
            filtered
              ? "Coba kata kunci lain atau hapus filter."
              : "Tambahkan pelanggan atau pihak yang memberi pekerjaan. Untuk pekerjaan sendiri, buat client “Internal”."
          }
        />
      )}
    </div>
  );
}

export default function ClientsPage({ searchParams }: PageProps<"/clients">) {
  return (
    <PageLayout
      title="Client"
      description="Pelanggan dan pihak yang memberi pekerjaan."
    >
      <Suspense fallback={<Spinner />}>
        <ClientResults searchParams={searchParams} />
      </Suspense>
    </PageLayout>
  );
}
