import { AlarmClock, Hourglass } from "lucide-react";
import type { TaskIndicators as TaskIndicatorValues } from "@/domain/entities/task";
import { Badge } from "../atoms/badge";
import { Icon } from "../atoms/icon";

/**
 * Penanda "Terlambat X hari" (merah) dan "Tertunda X hari" (kuning); selalu berupa teks,
 * bukan warna saja. Tidak tampil apa-apa bila tugas tidak terlambat/tertunda.
 */
export function TaskIndicators({
  indicators,
}: {
  indicators: TaskIndicatorValues;
}) {
  const { overdueDays, pendingDays } = indicators;
  if (overdueDays === null && pendingDays === null) return null;
  return (
    <>
      {overdueDays !== null ? (
        <Badge
          variant="outline"
          data-indicator="overdue"
          className="border-transparent bg-danger text-danger-foreground"
        >
          <Icon icon={AlarmClock} />
          Terlambat {overdueDays} hari
        </Badge>
      ) : null}
      {pendingDays !== null ? (
        <Badge
          variant="outline"
          data-indicator="pending"
          className="border-transparent bg-warning text-warning-foreground"
        >
          <Icon icon={Hourglass} />
          Tertunda {pendingDays} hari
        </Badge>
      ) : null}
    </>
  );
}
