"use client";

import { Plus } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import {
  Suspense,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { toast } from "sonner";
import type { QuickAddOptionsDto } from "@/application/dto/quick-add";
import { sameLabelName } from "@/domain/entities/label";
import { jakartaDate } from "@/domain/value-objects/calendar-date";
import { parseQuickAdd, quickAddTitle } from "@/domain/value-objects/quick-add";
import { projectSlugOf } from "@/lib/routes";
import { quickAddTaskAction } from "../../actions/task";
import { Icon } from "../atoms/icon";
import { Input } from "../atoms/input";
import { Kbd } from "../atoms/kbd";
import { NativeSelect } from "../atoms/native-select";
import { Spinner } from "../atoms/spinner";
import { FormAlert } from "../molecules/form-alert";
import {
  QuickAddPreview,
  type QuickAddPreviewLabel,
} from "../molecules/quick-add-preview";

/** Tombol N tidak diambil saat pengguna sedang mengetik atau ada dialog yang mengunci layar. */
function shouldIgnoreShortcut(event: globalThis.KeyboardEvent): boolean {
  if (
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.defaultPrevented
  ) {
    return true;
  }
  const target = event.target;
  if (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  ) {
    return true;
  }
  return Boolean(document.querySelector('[role="dialog"][aria-modal="true"]'));
}

type QuickAddFormProps = {
  options: QuickAddOptionsDto;
  /** Project halaman yang sedang dibuka; dipakai bila teks tidak menyebut project. */
  currentSlug: string | null;
};

function QuickAddForm({ options, currentSlug }: QuickAddFormProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const selectRef = useRef<HTMLSelectElement>(null);
  const [text, setText] = useState("");
  const [today, setToday] = useState(() => jakartaDate(new Date()));
  const [chosenProjectId, setChosenProjectId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const panelId = useId();
  const projectSelectId = useId();

  // Shortcut N dari mana saja di aplikasi.
  useEffect(() => {
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key.toLowerCase() !== "n" || shouldIgnoreShortcut(event)) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const parsed = parseQuickAdd(text, { today, projects: options.projects });
  const currentProject =
    options.projects.find((p) => p.slug === currentSlug) ?? null;
  const autoProjectId =
    parsed.projectIds.length === 1
      ? parsed.projectIds[0]!
      : parsed.projectIds.length === 0
        ? (currentProject?.id ?? null)
        : null;
  const projectId = chosenProjectId ?? autoProjectId;
  const project = options.projects.find((p) => p.id === projectId) ?? null;
  const title = project ? quickAddTitle(parsed, project.id) : parsed.title;
  // Kode client dengan beberapa project: pilihan dipersempit ke project client itu.
  const projectChoices =
    parsed.projectIds.length > 1
      ? options.projects.filter((p) => parsed.projectIds.includes(p.id))
      : options.projects;
  const labels: QuickAddPreviewLabel[] = parsed.labels.map((name) => {
    const existing = options.labels.find((l) => sameLabelName(l.name, name));
    if (existing) {
      return { name: existing.name, color: existing.color, state: "existing" };
    }
    return {
      name,
      color: null,
      state: options.canCreateLabels ? "new" : "skipped",
    };
  });

  function reset() {
    setText("");
    setChosenProjectId(null);
    setError(null);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending || !text.trim()) return;
    if (!projectId) {
      setError(
        parsed.projectIds.length > 1
          ? "Ada beberapa project untuk client itu. Pilih salah satu dulu."
          : "Pilih project untuk tugas ini dulu.",
      );
      selectRef.current?.focus();
      return;
    }
    startTransition(async () => {
      const result = await quickAddTaskAction(text, projectId);
      if (result.error) {
        setError(result.error);
        if (result.needsProject) selectRef.current?.focus();
        return;
      }
      reset();
      inputRef.current?.focus();
      const href = result.taskHref;
      toast.success(result.success, {
        description: result.note,
        action: href
          ? { label: "Buka", onClick: () => router.push(href) }
          : undefined,
      });
    });
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Escape") return;
    if (text) reset();
    else inputRef.current?.blur();
  }

  // Panel tetap terbuka selama fokus masih di dalam (misal pindah ke pilihan project).
  function onBlur(event: FocusEvent<HTMLFormElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setOpen(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      onFocus={() => setOpen(true)}
      onBlur={onBlur}
      className="relative w-full max-w-xl"
      noValidate
    >
      <div className="relative">
        <Icon
          icon={Plus}
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          ref={inputRef}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setToday(jakartaDate(new Date()));
            setError(null);
            if (!event.target.value.trim()) setChosenProjectId(null);
          }}
          onKeyDown={onInputKeyDown}
          aria-label="Tambah tugas cepat"
          aria-describedby={open ? panelId : undefined}
          aria-invalid={error ? true : undefined}
          placeholder="Tambah tugas cepat…"
          autoComplete="off"
          enterKeyHint="done"
          className="h-9 pr-9 pl-8"
        />
        <span className="absolute top-1/2 right-2 hidden -translate-y-1/2 sm:block">
          {pending ? <Spinner className="size-4" /> : <Kbd aria-hidden>N</Kbd>}
        </span>
      </div>
      {open ? (
        <div
          id={panelId}
          className="fixed inset-x-4 top-16 z-40 flex flex-col gap-3 rounded-xl border bg-popover p-3 text-popover-foreground shadow-lg md:absolute md:inset-x-0 md:top-full md:mt-2"
        >
          {text.trim() ? (
            <>
              <QuickAddPreview
                title={title}
                project={project}
                priority={parsed.priority}
                labels={labels}
                dueDate={parsed.dueDate}
              />
              <div className="flex flex-col gap-1">
                <label
                  htmlFor={projectSelectId}
                  className="text-xs text-muted-foreground"
                >
                  Project
                </label>
                <NativeSelect
                  ref={selectRef}
                  id={projectSelectId}
                  value={projectId ?? ""}
                  onChange={(event) => {
                    setChosenProjectId(event.target.value || null);
                    setError(null);
                  }}
                >
                  <option value="" disabled>
                    Pilih project…
                  </option>
                  {projectChoices.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.clientCode} · {p.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              {error ? <FormAlert tone="error">{error}</FormAlert> : null}
              <p className="text-xs text-muted-foreground">
                Tekan Enter untuk menyimpan, Esc untuk batal.
              </p>
            </>
          ) : (
            <div className="flex flex-col gap-1 text-xs text-muted-foreground">
              <p className="text-sm text-foreground">
                Tulis judul tugas, lalu tekan Enter.
              </p>
              <p>Tambahan yang boleh dilewati:</p>
              <ul className="list-inside list-disc">
                <li>
                  kode client atau nama project di depan:{" "}
                  <code>bsc perbaiki PDF</code>
                </li>
                <li>
                  prioritas: <code>!p0</code> (mendesak) sampai <code>!p4</code>
                </li>
                <li>
                  label: <code>#bug</code>
                </li>
                <li>
                  tenggat: <code>@besok</code>, <code>@lusa</code>, atau{" "}
                  <code>@25-12</code>
                </li>
              </ul>
            </div>
          )}
        </div>
      ) : null}
    </form>
  );
}

function QuickAddWithCurrentProject({
  options,
}: {
  options: QuickAddOptionsDto;
}) {
  return (
    <QuickAddForm
      options={options}
      currentSlug={projectSlugOf(usePathname())}
    />
  );
}

/**
 * Quick add di bar atas: satu baris teks (`bsc fix pdf !p1 #bug @besok`) dengan pratinjau
 * sebelum disimpan dan shortcut N. Project dari kata di depan, dari halaman project yang
 * sedang dibuka, atau dipilih pengguna. `usePathname` bisa menunda render di route dinamis
 * (cacheComponents), jadi dibungkus Suspense sendiri seperti `Sidebar`.
 */
export function QuickAddBar({ options }: { options: QuickAddOptionsDto }) {
  if (!options.canCreate) return null;
  return (
    <Suspense fallback={<QuickAddForm options={options} currentSlug={null} />}>
      <QuickAddWithCurrentProject options={options} />
    </Suspense>
  );
}
