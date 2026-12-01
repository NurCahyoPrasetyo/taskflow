import Form from "next/form";
import Link from "next/link";
import type {
  ActivityFilterValues,
  ActivityMemberOption,
} from "@/application/dto/activity";
import {
  ACTIVITY_ACTIONS,
  ACTIVITY_ENTITY_TYPES,
} from "@/domain/entities/activity";
import { Button } from "../atoms/button";
import { Input } from "../atoms/input";
import { Label } from "../atoms/label";
import { NativeSelect } from "../atoms/native-select";
import {
  ACTIVITY_ACTION_LABELS,
  ACTIVITY_ENTITY_LABELS,
} from "./activity-labels";

type ActivityFiltersProps = {
  /** Path halaman, misal `/activity`; filter dikirim sebagai query string. */
  action: string;
  values: ActivityFilterValues;
  /** Kosong = filter anggota tidak ditampilkan (user hanya melihat aktivitasnya sendiri). */
  members: ActivityMemberOption[];
};

/** Filter halaman Aktivitas: anggota, jenis data, aksi, dan rentang tanggal (form GET). */
export function ActivityFilters({
  action,
  values,
  members,
}: ActivityFiltersProps) {
  return (
    <Form
      action={action}
      // Dibuat ulang saat filter di URL berubah agar isian ikut, misal setelah Hapus filter.
      key={JSON.stringify(values)}
      aria-label="Filter aktivitas"
      className="grid gap-3 rounded-xl border p-3 sm:grid-cols-2 md:p-4 lg:grid-cols-3"
    >
      {members.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filter-actor">Anggota</Label>
          <NativeSelect
            id="filter-actor"
            name="actorId"
            defaultValue={values.actorId ?? ""}
          >
            <option value="">Semua anggota</option>
            {members.map((member) => (
              <option key={member.userId} value={member.userId}>
                {member.name}
              </option>
            ))}
          </NativeSelect>
        </div>
      ) : null}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="filter-entity">Jenis data</Label>
        <NativeSelect
          id="filter-entity"
          name="entityType"
          defaultValue={values.entityType ?? ""}
        >
          <option value="">Semua jenis</option>
          {ACTIVITY_ENTITY_TYPES.map((type) => (
            <option key={type} value={type}>
              {ACTIVITY_ENTITY_LABELS[type]}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="filter-action">Aksi</Label>
        <NativeSelect
          id="filter-action"
          name="action"
          defaultValue={values.action ?? ""}
        >
          <option value="">Semua aksi</option>
          {ACTIVITY_ACTIONS.map((value) => (
            <option key={value} value={value}>
              {ACTIVITY_ACTION_LABELS[value]}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="filter-from">Dari tanggal</Label>
        <Input
          id="filter-from"
          name="from"
          type="date"
          defaultValue={values.from ?? ""}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="filter-to">Sampai tanggal</Label>
        <Input
          id="filter-to"
          name="to"
          type="date"
          defaultValue={values.to ?? ""}
        />
      </div>
      <div className="flex items-end gap-2">
        <Button type="submit">Terapkan</Button>
        <Button variant="ghost" asChild>
          <Link href={action}>Hapus filter</Link>
        </Button>
      </div>
    </Form>
  );
}
