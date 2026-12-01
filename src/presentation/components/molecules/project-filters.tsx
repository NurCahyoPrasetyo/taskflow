import Form from "next/form";
import Link from "next/link";
import type { ProjectListDto } from "@/application/dto/project";
import { Button } from "../atoms/button";
import { Label } from "../atoms/label";
import { NativeSelect } from "../atoms/native-select";
import { SearchBox } from "./search-box";

type ProjectFiltersProps = {
  /** Path halaman, misal `/projects`; filter dikirim sebagai query string. */
  action: string;
  values: ProjectListDto["filter"];
};

/** Cari project dan saring aktif/diarsipkan (form GET). */
export function ProjectFilters({ action, values }: ProjectFiltersProps) {
  return (
    <Form
      action={action}
      // Dibuat ulang saat filter di URL berubah agar isian ikut, misal setelah Hapus filter.
      key={JSON.stringify(values)}
      aria-label="Filter project"
      className="flex flex-wrap items-end gap-3"
    >
      <SearchBox
        name="search"
        label="Cari project"
        placeholder="Cari nama atau nama lain…"
        defaultValue={values.search ?? ""}
        className="min-w-56 flex-1"
      />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="project-filter-status">Status</Label>
        <NativeSelect
          id="project-filter-status"
          name="status"
          defaultValue={values.status}
        >
          <option value="active">Aktif</option>
          <option value="archived">Diarsipkan</option>
          <option value="all">Semua</option>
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
