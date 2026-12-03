import { Badge } from "../atoms/badge";
import { ClientColorDot } from "./client-code-badge";

/** Label tugas: nama + titik warna (warna tidak dipakai sebagai satu-satunya penanda). */
export function LabelBadge({
  name,
  color,
}: {
  name: string;
  color: string | null;
}) {
  return (
    <Badge variant="outline" className="gap-1.5 font-normal">
      <ClientColorDot color={color} className="size-2" />
      {name}
    </Badge>
  );
}
