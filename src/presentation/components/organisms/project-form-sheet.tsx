"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState, type ReactNode } from "react";
import { toast } from "sonner";
import type {
  ClientOptionDto,
  ProjectDetailDto,
} from "@/application/dto/project";
import { CLIENTS_PATH, projectPath } from "@/lib/routes";
import {
  saveProjectAction,
  type ProjectFormState,
} from "../../actions/project";
import { Button } from "../atoms/button";
import { Label } from "../atoms/label";
import { NativeSelect } from "../atoms/native-select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../atoms/sheet";
import { Textarea } from "../atoms/textarea";
import { ColorPicker } from "../molecules/color-picker";
import { FormAlert } from "../molecules/form-alert";
import { FormField } from "../molecules/form-field";

type ProjectFormSheetProps = {
  /** Kosong = tambah project baru. */
  project?: ProjectDetailDto;
  /** Client yang bisa dipilih (client aktif). */
  clientOptions: ClientOptionDto[];
  /** Client terpilih saat menambah, misal dari halaman detail client. */
  defaultClientId?: string;
  /** Tombol pembuka panel. */
  trigger: ReactNode;
};

/**
 * Panel samping berisi form tambah/ubah project. Ditutup otomatis setelah tersimpan; bila
 * alamat project berubah, halaman pindah ke alamat baru.
 */
export function ProjectFormSheet({
  project,
  clientOptions,
  defaultClientId,
  trigger,
}: ProjectFormSheetProps) {
  const router = useRouter();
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
            {project ? `Ubah ${project.name}` : "Tambah project"}
          </SheetTitle>
          <SheetDescription>
            Project mengelompokkan tugas untuk satu client. Hanya client dan
            nama yang wajib diisi.
          </SheetDescription>
        </SheetHeader>
        {clientOptions.length > 0 ? (
          <ProjectForm
            key={session}
            project={project}
            clientOptions={clientOptions}
            defaultClientId={defaultClientId}
            onSaved={(message, slug) => {
              setOpen(false);
              toast.success(message);
              if (project && slug && slug !== project.slug) {
                router.replace(projectPath(slug));
              }
            }}
          />
        ) : (
          <div className="flex flex-col gap-3 px-4 pb-4 text-sm">
            <p>Belum ada client aktif. Tambahkan client dulu.</p>
            <Button asChild variant="outline" className="self-start">
              <Link href={CLIENTS_PATH}>Buka halaman Client</Link>
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function ProjectForm({
  project,
  clientOptions,
  defaultClientId,
  onSaved,
}: Omit<ProjectFormSheetProps, "trigger"> & {
  onSaved: (message: string, slug: string | undefined) => void;
}) {
  const [state, formAction, pending] = useActionState<
    ProjectFormState,
    FormData
  >(async (previous, formData) => {
    const result = await saveProjectAction(
      project?.id ?? null,
      previous,
      formData,
    );
    if (result.success) onSaved(result.success, result.slug);
    return result;
  }, {});
  const saved: Record<string, string | null> = project
    ? { ...project, aliases: project.aliases.join(", ") }
    : { clientId: defaultClientId ?? clientOptions[0]?.id ?? "" };
  const value = (field: keyof NonNullable<ProjectFormState["values"]>) =>
    state.values?.[field] ?? saved[field] ?? "";
  const errors = state.fieldErrors ?? {};

  // Id diawali `project-` agar tidak bentrok dengan form lain yang tersimpan tersembunyi.
  return (
    <form
      action={formAction}
      noValidate
      className="flex flex-col gap-4 px-4 pb-4"
    >
      {state.error ? <FormAlert tone="error">{state.error}</FormAlert> : null}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="project-clientId">Client</Label>
        <NativeSelect
          id="project-clientId"
          name="clientId"
          defaultValue={value("clientId")}
          aria-invalid={errors.clientId ? true : undefined}
          aria-describedby={
            errors.clientId ? "project-clientId-error" : undefined
          }
        >
          {clientOptions.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name} ({client.code})
            </option>
          ))}
        </NativeSelect>
        {errors.clientId ? (
          <p id="project-clientId-error" className="text-sm text-destructive">
            {errors.clientId}
          </p>
        ) : null}
      </div>
      <FormField
        id="project-name"
        name="name"
        label="Nama project"
        required
        autoFocus
        placeholder="Contoh: Website Toko"
        defaultValue={value("name")}
        error={errors.name}
      />
      <FormField
        id="project-aliases"
        name="aliases"
        label="Nama lain"
        placeholder="Contoh: Web Toko, WT"
        hint="Sebutan lain untuk project ini, pisahkan dengan koma. Dipakai saat mencatat tugas dengan cepat dan saat memindahkan catatan lama."
        defaultValue={value("aliases")}
        error={errors.aliases}
      />
      <FormField
        id="project-slug"
        name="slug"
        label={
          project ? "Alamat halaman" : "Alamat halaman (boleh dikosongkan)"
        }
        required={Boolean(project)}
        placeholder="Contoh: website-toko"
        hint={
          project
            ? "Bagian akhir link halaman project ini."
            : "Bagian akhir link halaman project. Kosongkan agar dibuat otomatis dari nama."
        }
        defaultValue={value("slug")}
        error={errors.slug}
      />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="project-description">Deskripsi</Label>
        <Textarea
          id="project-description"
          name="description"
          rows={3}
          defaultValue={value("description")}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={
            errors.description ? "project-description-error" : undefined
          }
        />
        {errors.description ? (
          <p
            id="project-description-error"
            className="text-sm text-destructive"
          >
            {errors.description}
          </p>
        ) : null}
      </div>
      <ColorPicker
        idPrefix="project"
        defaultValue={value("color")}
        error={errors.color}
      />
      <FormField
        id="project-repoUrl"
        name="repoUrl"
        label="Link repo"
        type="url"
        autoComplete="off"
        placeholder="https://github.com/…"
        defaultValue={value("repoUrl")}
        error={errors.repoUrl}
      />
      <FormField
        id="project-stageUrl"
        name="stageUrl"
        label="Link stage"
        type="url"
        autoComplete="off"
        placeholder="https://stage.contoh.com"
        defaultValue={value("stageUrl")}
        error={errors.stageUrl}
      />
      <FormField
        id="project-prodUrl"
        name="prodUrl"
        label="Link production"
        type="url"
        autoComplete="off"
        placeholder="https://contoh.com"
        defaultValue={value("prodUrl")}
        error={errors.prodUrl}
      />
      <Button type="submit" disabled={pending} className="self-start">
        {pending
          ? "Sedang menyimpan…"
          : project
            ? "Simpan perubahan"
            : "Tambah project"}
      </Button>
    </form>
  );
}
