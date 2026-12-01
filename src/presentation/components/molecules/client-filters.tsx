import Form from "next/form";
import Link from "next/link";
import type { ClientListDto } from "@/application/dto/client";
import { Button } from "../atoms/button";
import { Label } from "../atoms/label";
import { NativeSelect } from "../atoms/native-select";
import { SearchBox } from "./search-box";

type ClientFiltersProps = {
  /** Path halaman, misal `/clients`; filter dikirim sebagai query string. */
  action: string;
  values: ClientListDto["filter"];
};

/** Cari client dan saring aktif/nonaktif (form GET). */
export function ClientFilters({ action, values }: ClientFiltersProps) {
  return (
    <Form
      action={action}
      // Dibuat ulang saat filter di URL berubah agar isian ikut, misal setelah Hapus filter.
      key={JSON.stringify(values)}
      aria-label="Filter client"
      className="flex flex-wrap items-end gap-3"
    >
      <SearchBox
        name="search"
        label="Cari client"
        placeholder="Cari kode, nama, atau PIC…"
        defaultValue={values.search ?? ""}
        className="min-w-56 flex-1"
      />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="filter-status">Status</Label>
        <NativeSelect
          id="filter-status"
          name="status"
          defaultValue={values.status ?? "all"}
        >
          <option value="all">Semua</option>
          <option value="active">Aktif</option>
          <option value="inactive">Nonaktif</option>
        </NativeSelect>
      </div>
      <div className="flex gap-2">
        <Button type="submit">Terapkan</Button>
        <Button variant="ghost" asChild>
          <Link href={action}>Hapus filter</Link>
        </Button>
      </div>
    </Form>
  );
}
