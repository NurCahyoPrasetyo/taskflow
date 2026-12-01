"use client";

import { useActionState, useState, type ReactNode } from "react";
import { toast } from "sonner";
import type { ClientDetailDto } from "@/application/dto/client";
import { CLIENT_COLORS } from "@/domain/entities/client";
import { saveClientAction, type ClientFormState } from "../../actions/client";
import { Button } from "../atoms/button";
import { Label } from "../atoms/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../atoms/sheet";
import { Textarea } from "../atoms/textarea";
import {
  CLIENT_COLOR_LABELS,
  ClientColorDot,
} from "../molecules/client-code-badge";
import { FormAlert } from "../molecules/form-alert";
import { FormField } from "../molecules/form-field";

type ClientFormSheetProps = {
  /** Kosong = tambah client baru. */
  client?: ClientDetailDto;
  /** Tombol pembuka panel. */
  trigger: ReactNode;
};

/** Panel samping berisi form tambah/ubah client. Ditutup otomatis setelah tersimpan. */
export function ClientFormSheet({ client, trigger }: ClientFormSheetProps) {
  const [open, setOpen] = useState(false);
  // Form dipasang ulang setiap panel dibuka agar isian lama yang gagal tidak tertinggal.
  const [session, setSession] = useState(0);

  function onOpenChange(next: boolean) {
    if (next) setSession((value) => value + 1);
    setOpen(next);
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>
            {client ? `Ubah ${client.name}` : "Tambah client"}
          </SheetTitle>
          <SheetDescription>
            Pelanggan atau pihak yang memberi pekerjaan. Hanya nama yang wajib
            diisi.
          </SheetDescription>
        </SheetHeader>
        <ClientForm
          key={session}
          client={client}
          onSaved={(message) => {
            setOpen(false);
            toast.success(message);
          }}
        />
      </SheetContent>
    </Sheet>
  );
}

function ClientForm({
  client,
  onSaved,
}: {
  client?: ClientDetailDto;
  onSaved: (message: string) => void;
}) {
  const [state, formAction, pending] = useActionState<
    ClientFormState,
    FormData
  >(async (previous, formData) => {
    const result = await saveClientAction(
      client?.id ?? null,
      previous,
      formData,
    );
    if (result.success) onSaved(result.success);
    return result;
  }, {});
  // Id diawali `client-`: halaman yang dibuka sebelumnya (misal Daftar) bisa masih tersimpan
  // tersembunyi di halaman dengan id `field-name` yang sama.
  const value = (field: keyof NonNullable<ClientFormState["values"]>) =>
    state.values?.[field] ?? (client ? (client[field] ?? "") : "");
  const errors = state.fieldErrors ?? {};
  const color = value("color").toLowerCase();
  const colorOptions: string[] = [...CLIENT_COLORS];
  if (color && !colorOptions.includes(color)) colorOptions.push(color);

  return (
    <form
      action={formAction}
      noValidate
      className="flex flex-col gap-4 px-4 pb-4"
    >
      {state.error ? <FormAlert tone="error">{state.error}</FormAlert> : null}
      <FormField
        id="client-name"
        name="name"
        label="Nama client"
        required
        autoFocus
        placeholder="Contoh: PT Nusantara Digital"
        defaultValue={value("name")}
        error={errors.name}
      />
      <FormField
        id="client-code"
        name="code"
        label={client ? "Kode singkat" : "Kode singkat (boleh dikosongkan)"}
        required={Boolean(client)}
        autoCapitalize="characters"
        placeholder="Contoh: NUSA"
        hint={
          client
            ? "Dipakai untuk mencatat tugas dengan cepat."
            : "Dipakai untuk mencatat tugas dengan cepat. Kosongkan agar dibuat otomatis dari nama."
        }
        defaultValue={value("code")}
        error={errors.code}
      />
      <FormField
        id="client-picName"
        name="picName"
        label="Nama PIC"
        hint="Orang yang biasa kamu hubungi di client ini."
        defaultValue={value("picName")}
        error={errors.picName}
      />
      <FormField
        id="client-email"
        name="email"
        label="Email"
        type="email"
        autoComplete="off"
        defaultValue={value("email")}
        error={errors.email}
      />
      <FormField
        id="client-phone"
        name="phone"
        label="Telepon"
        type="tel"
        autoComplete="off"
        placeholder="Contoh: 0812-3456-7890"
        defaultValue={value("phone")}
        error={errors.phone}
      />
      <fieldset
        className="flex flex-col gap-2"
        aria-describedby={errors.color ? "client-color-error" : undefined}
      >
        <legend className="mb-2 text-sm font-medium">Warna</legend>
        <div className="flex flex-wrap gap-2">
          <ColorOption value="" label="Tanpa warna" defaultColor={color} />
          {colorOptions.map((option) => (
            <ColorOption
              key={option}
              value={option}
              label={
                CLIENT_COLOR_LABELS[
                  option as keyof typeof CLIENT_COLOR_LABELS
                ] ?? "Warna lain"
              }
              defaultColor={color}
            />
          ))}
        </div>
        {errors.color ? (
          <p id="client-color-error" className="text-sm text-destructive">
            {errors.color}
          </p>
        ) : null}
      </fieldset>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="client-notes">Catatan</Label>
        <Textarea
          id="client-notes"
          name="notes"
          rows={3}
          defaultValue={value("notes")}
          aria-invalid={errors.notes ? true : undefined}
          aria-describedby={errors.notes ? "client-notes-error" : undefined}
        />
        {errors.notes ? (
          <p id="client-notes-error" className="text-sm text-destructive">
            {errors.notes}
          </p>
        ) : null}
      </div>
      <Button type="submit" disabled={pending} className="self-start">
        {pending
          ? "Sedang menyimpan…"
          : client
            ? "Simpan perubahan"
            : "Tambah client"}
      </Button>
    </form>
  );
}

function ColorOption({
  value,
  label,
  defaultColor,
}: {
  value: string;
  label: string;
  defaultColor: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1 text-sm has-checked:border-ring has-checked:ring-2 has-checked:ring-ring/50 has-focus-visible:ring-3 has-focus-visible:ring-ring">
      <input
        type="radio"
        name="color"
        value={value}
        defaultChecked={value === defaultColor}
        className="sr-only"
      />
      <ClientColorDot color={value || null} />
      {label}
    </label>
  );
}
