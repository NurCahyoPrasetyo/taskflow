import type { Metadata } from "next";
import { History } from "lucide-react";
import { Suspense } from "react";
import type { ActivityFilterValues } from "@/application/dto/activity";
import { listActivity } from "@/lib/container";
import { getRequestContext } from "@/lib/request-context";
import { Spinner } from "@/presentation/components/atoms/spinner";
import { ActivityFilters } from "@/presentation/components/molecules/activity-filters";
import { ActivityList } from "@/presentation/components/molecules/activity-list";
import { EmptyState } from "@/presentation/components/molecules/empty-state";
import { PaginationLinks } from "@/presentation/components/molecules/pagination-links";
import { PageLayout } from "@/presentation/components/templates/page-layout";

export const metadata: Metadata = { title: "Aktivitas · TaskFlow" };

const ACTIVITY_PATH = "/activity";

type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

function hrefFor(filter: ActivityFilterValues, page: number): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filter)) {
    if (value) params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${ACTIVITY_PATH}?${query}` : ACTIVITY_PATH;
}

async function ActivityResults({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [ctx, params] = await Promise.all([getRequestContext(), searchParams]);
  const result = await listActivity().execute(ctx, {
    actorId: first(params.actorId),
    entityType: first(params.entityType),
    action: first(params.action),
    from: first(params.from),
    to: first(params.to),
    page: first(params.page),
  });
  // Tanpa izin melihat semua, filter anggota disembunyikan dan tidak ikut di URL.
  const filter = result.canViewAll
    ? result.filter
    : { ...result.filter, actorId: undefined };
  const filtered = Object.values(filter).some(Boolean);

  return (
    <div className="flex flex-col gap-6">
      {result.canViewAll ? null : (
        <p className="text-sm text-muted-foreground">
          Kamu melihat aktivitasmu sendiri. Aktivitas anggota lain hanya
          terlihat oleh Owner dan Admin.
        </p>
      )}
      <ActivityFilters
        action={ACTIVITY_PATH}
        values={filter}
        members={result.members}
      />
      {result.items.length > 0 ? (
        <ActivityList items={result.items} />
      ) : (
        <EmptyState
          icon={History}
          title={filtered ? "Tidak ada yang cocok" : "Belum ada aktivitas"}
          description={
            filtered
              ? "Coba ubah atau hapus filter."
              : "Perubahan data di workspace ini akan tercatat di sini."
          }
        />
      )}
      <PaginationLinks
        page={result.page}
        hasNextPage={result.hasNextPage}
        hrefFor={(page) => hrefFor(filter, page)}
      />
    </div>
  );
}

export default function ActivityPage({ searchParams }: PageProps<"/activity">) {
  return (
    <PageLayout
      title="Aktivitas"
      description="Siapa mengubah apa dan kapan di workspace ini."
    >
      <Suspense fallback={<Spinner />}>
        <ActivityResults searchParams={searchParams} />
      </Suspense>
    </PageLayout>
  );
}
