import { cn } from "cn";
import { CLIENT_COLORS } from "@/domain/entities/client";

/** Nama warna client di form, dalam bahasa sehari-hari. */
export const CLIENT_COLOR_LABELS: Record<
  (typeof CLIENT_COLORS)[number],
  string
> = {
  "#2563eb": "Biru",
  "#16a34a": "Hijau",
  "#dc2626": "Merah",
  "#d97706": "Oranye",
  "#7c3aed": "Ungu",
  "#db2777": "Merah muda",
  "#0891b2": "Toska",
  "#4b5563": "Abu-abu",
};

/** Titik warna client; tanpa warna tampil sebagai lingkaran bergaris. */
export function ClientColorDot({
  color,
  className,
}: {
  color: string | null;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-2.5 shrink-0 rounded-full",
        color ? null : "border border-muted-foreground",
        className,
      )}
      style={color ? { backgroundColor: color } : undefined}
    />
  );
}

/** Kode singkat client (dipakai di quick add) beserta titik warnanya. */
export function ClientCodeBadge({
  code,
  color,
}: {
  code: string;
  color: string | null;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 font-mono text-xs font-medium">
      <ClientColorDot color={color} />
      {code}
    </span>
  );
}
