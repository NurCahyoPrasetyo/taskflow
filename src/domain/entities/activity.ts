import { TASK_STATUSES, type TaskStatus } from "../value-objects/task-status";

/** Jenis data yang dicatat di log aktivitas. Task berikutnya menambah jenis baru di sini. */
export const ACTIVITY_ENTITY_TYPES = [
  "workspace",
  "client",
  "project",
  "task",
  "user",
  "role",
  "member",
  "invitation",
  "label",
] as const;

export type ActivityEntityType = (typeof ACTIVITY_ENTITY_TYPES)[number];

export const ACTIVITY_ACTIONS = [
  "created",
  "updated",
  "deleted",
  "restored",
  "status_changed",
  "logged_in",
  "logged_out",
  "revoked",
  "joined",
  "deactivated",
  "activated",
  "archived",
  "member_added",
  "member_removed",
] as const;

export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];

/** Hanya field yang berubah: nilai sebelum → sesudah (null bila belum/tidak ada). */
export type ActivityChanges = Record<
  string,
  { before: unknown; after: unknown }
>;

/** Siapa yang melakukan aksi dan di workspace mana. `RequestContext` memenuhi tipe ini. */
export type ActivityActor = {
  workspaceId: string;
  user: { id: string; name: string };
};

/** Data yang dikirim use case ke `ActivityLogger`. */
export type ActivityEntry = {
  entityType: ActivityEntityType;
  entityId: string;
  action: ActivityAction;
  /** Nama yang mudah dikenali, misal judul tugas atau nama client, untuk kalimat ringkasan. */
  entityLabel: string;
  changes?: ActivityChanges;
};

/** Baris log yang siap disimpan; `summary` sudah berupa kalimat siap tampil. */
export type NewActivityLog = {
  workspaceId: string;
  actorId: string | null;
  entityType: ActivityEntityType;
  entityId: string;
  action: ActivityAction;
  summary: string;
  changes: ActivityChanges | null;
};

export type ActivityLog = NewActivityLog & {
  id: string;
  actorName: string | null;
  createdAt: Date;
};

export function isActivityEntityType(
  value: string,
): value is ActivityEntityType {
  return (ACTIVITY_ENTITY_TYPES as readonly string[]).includes(value);
}

export function isActivityAction(value: string): value is ActivityAction {
  return (ACTIVITY_ACTIONS as readonly string[]).includes(value);
}

// Dibandingkan tanpa huruf besar/kecil dan tanpa "_", jadi `tokenHash` = `token_hash`.
const SENSITIVE_KEYS = new Set([
  "password",
  "passwordhash",
  "token",
  "tokenhash",
  "accesstoken",
  "refreshtoken",
  "idtoken",
  "secret",
]);

export function isSensitiveField(key: string): boolean {
  return SENSITIVE_KEYS.has(key.toLowerCase().replaceAll("_", ""));
}

function normalize(value: unknown): unknown {
  if (value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  return value;
}

function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Field yang berbeda antara `before` dan `after`, tanpa field sensitif (password, token).
 * Data baru: `before` = `{}`; data dihapus: `after` = `{}`. Date disimpan sebagai ISO string.
 */
export function diffChanges(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): ActivityChanges {
  const changes: ActivityChanges = {};
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const key of keys) {
    if (isSensitiveField(key)) continue;
    const from = normalize(before[key]);
    const to = normalize(after[key]);
    if (!sameValue(from, to)) changes[key] = { before: from, after: to };
  }
  return changes;
}

const ENTITY_NOUNS: Record<ActivityEntityType, string> = {
  workspace: "workspace",
  client: "client",
  project: "project",
  task: "tugas",
  user: "akun",
  role: "role",
  member: "anggota",
  invitation: "undangan",
  label: "label",
};

const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "Belum mulai",
  in_progress: "Dikerjakan",
  blocked: "Tertahan",
  done: "Selesai",
  dropped: "Dibatalkan",
};

function statusLabel(value: unknown): string {
  return typeof value === "string" &&
    (TASK_STATUSES as readonly string[]).includes(value)
    ? TASK_STATUS_LABELS[value as TaskStatus]
    : "status lain";
}

const quote = (value: unknown) => `"${String(value ?? "")}"`;

/** Satu poin checklist di `changes.checklistItem` (null = belum ada / sudah dihapus). */
type ChecklistSnapshot = { title: string; done: boolean } | null;

function checklistSummary(
  actor: string,
  label: string,
  { before, after }: { before: unknown; after: unknown },
): string {
  const from = before as ChecklistSnapshot;
  const to = after as ChecklistSnapshot;
  if (!from && to) {
    return `${actor} menambahkan ${quote(to.title)} ke checklist tugas ${label}`;
  }
  if (from && !to) {
    return `${actor} menghapus ${quote(from.title)} dari checklist tugas ${label}`;
  }
  if (from && to && from.done !== to.done) {
    return to.done
      ? `${actor} mencentang ${quote(to.title)} di checklist tugas ${label}`
      : `${actor} menghapus centang ${quote(to.title)} di checklist tugas ${label}`;
  }
  if (from && to && from.title !== to.title) {
    return `${actor} mengubah ${quote(from.title)} menjadi ${quote(to.title)} di checklist tugas ${label}`;
  }
  return `${actor} mengubah checklist tugas ${label}`;
}

type SummaryInput = {
  actorName: string | null;
  entityType: ActivityEntityType;
  action: ActivityAction;
  entityLabel: string;
  changes?: ActivityChanges;
};

/**
 * Kalimat ringkasan per aksi, disimpan di `activity_log.summary` agar halaman Aktivitas
 * tidak perlu merakit kalimat. Contoh: `Cahyo memindahkan "Fix PDF" dari Dikerjakan ke Selesai`.
 */
export function activitySummary({
  actorName,
  entityType,
  action,
  entityLabel,
  changes,
}: SummaryInput): string {
  const actor = actorName?.trim() || "Sistem";
  const noun = ENTITY_NOUNS[entityType];
  const label = quote(entityLabel);

  switch (action) {
    case "created":
      if (entityType === "invitation") {
        const role = changes?.role?.after;
        return role
          ? `${actor} mengundang ${label} sebagai ${String(role)}`
          : `${actor} mengundang ${label}`;
      }
      return entityType === "client"
        ? `${actor} menambahkan ${noun} ${label}`
        : `${actor} membuat ${noun} ${label}`;
    case "updated": {
      const fields = Object.keys(changes ?? {});
      const name = changes?.name;
      if (fields.length === 1 && name) {
        return `${actor} mengubah nama ${noun} dari ${quote(name.before)} menjadi ${quote(name.after)}`;
      }
      const role = changes?.role;
      if (fields.length === 1 && role) {
        return `${actor} mengubah role ${label} dari ${String(role.before)} menjadi ${String(role.after)}`;
      }
      if (fields.length === 1 && changes?.permissions) {
        return `${actor} mengubah akses ${noun} ${label}`;
      }
      const title = changes?.title;
      if (fields.length === 1 && title) {
        return `${actor} mengubah judul ${noun} dari ${quote(title.before)} menjadi ${quote(title.after)}`;
      }
      if (fields.length === 1 && changes?.labels) {
        return `${actor} mengubah label ${noun} ${label}`;
      }
      if (fields.length === 1 && changes?.checklistItem) {
        return checklistSummary(actor, label, changes.checklistItem);
      }
      if (fields.length === 1 && changes?.checklistOrder) {
        return `${actor} mengubah urutan checklist ${noun} ${label}`;
      }
      return `${actor} mengubah ${noun} ${label}`;
    }
    case "deleted":
      return `${actor} menghapus ${noun} ${label}`;
    case "restored":
      return `${actor} memulihkan ${noun} ${label}`;
    case "status_changed": {
      const status = changes?.status;
      return status
        ? `${actor} memindahkan ${label} dari ${statusLabel(status.before)} ke ${statusLabel(status.after)}`
        : `${actor} mengubah status ${label}`;
    }
    case "logged_in":
      return `${actor} masuk`;
    case "logged_out":
      return `${actor} keluar`;
    case "revoked":
      return `${actor} membatalkan ${noun} ${label}`;
    case "joined": {
      const role = changes?.role?.after;
      return role
        ? `${actor} bergabung ke workspace sebagai ${String(role)}`
        : `${actor} bergabung ke workspace`;
    }
    case "deactivated":
      return `${actor} menonaktifkan ${noun} ${label}`;
    case "activated":
      return `${actor} mengaktifkan lagi ${noun} ${label}`;
    case "archived":
      return `${actor} mengarsipkan ${noun} ${label}`;
    case "member_added": {
      const member = changes?.member?.after;
      return member
        ? `${actor} menambahkan ${String(member)} ke ${noun} ${label}`
        : `${actor} menambahkan anggota ke ${noun} ${label}`;
    }
    case "member_removed": {
      const member = changes?.member?.before;
      return member
        ? `${actor} mengeluarkan ${String(member)} dari ${noun} ${label}`
        : `${actor} mengeluarkan anggota dari ${noun} ${label}`;
    }
  }
}

/** Baris log dari aksi pengguna: `changes` dibersihkan dari field sensitif, `summary` dibuat. */
export function createActivityLog(
  actor: ActivityActor,
  entry: ActivityEntry,
): NewActivityLog {
  const changes = entry.changes
    ? Object.fromEntries(
        Object.entries(entry.changes).filter(([key]) => !isSensitiveField(key)),
      )
    : {};
  const hasChanges = Object.keys(changes).length > 0;
  return {
    workspaceId: actor.workspaceId,
    actorId: actor.user.id,
    entityType: entry.entityType,
    entityId: entry.entityId,
    action: entry.action,
    summary: activitySummary({
      actorName: actor.user.name,
      entityType: entry.entityType,
      action: entry.action,
      entityLabel: entry.entityLabel,
      changes: hasChanges ? changes : undefined,
    }),
    changes: hasChanges ? changes : null,
  };
}
