import { History } from "lucide-react";
import type { ActivityItemDto } from "@/application/dto/activity";
import { ActivityList } from "../molecules/activity-list";
import { EmptyState } from "../molecules/empty-state";

type HistoryTabProps = {
  /** Hasil `GetEntityHistory` untuk satu data (workspace, client, project, tugas). */
  entries: ActivityItemDto[];
  /** Awalan id judul agar unik, misal `riwayat-task`. */
  idPrefix?: string;
};

/** Tab Riwayat di detail data: siapa mengubah apa dan kapan. Data lewat props. */
export function HistoryTab({ entries, idPrefix = "riwayat" }: HistoryTabProps) {
  if (entries.length === 0) {
    return (
      <EmptyState
        icon={History}
        title="Belum ada riwayat"
        description="Perubahan pada data ini akan muncul di sini."
      />
    );
  }
  return <ActivityList items={entries} idPrefix={idPrefix} />;
}
