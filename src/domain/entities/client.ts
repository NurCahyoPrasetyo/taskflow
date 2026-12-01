import { ClientInUseError } from "../errors/domain-error";

export const CLIENT_NAME_MAX_LENGTH = 100;
export const CLIENT_PIC_NAME_MAX_LENGTH = 100;
export const CLIENT_PHONE_MAX_LENGTH = 30;
export const CLIENT_NOTES_MAX_LENGTH = 1000;

/** Pilihan warna client (label di UI); nilai lain berformat `#rrggbb` tetap diterima. */
export const CLIENT_COLORS = [
  "#2563eb",
  "#16a34a",
  "#dc2626",
  "#d97706",
  "#7c3aed",
  "#db2777",
  "#0891b2",
  "#4b5563",
] as const;

export function isClientColor(value: string): boolean {
  return /^#[0-9a-f]{6}$/.test(value);
}

/** Isian client yang bisa diubah pengguna; teks kosong disimpan sebagai null. */
export type ClientFields = {
  code: string;
  name: string;
  picName: string | null;
  email: string | null;
  phone: string | null;
  color: string | null;
  notes: string | null;
};

export type Client = ClientFields & {
  id: string;
  workspaceId: string;
  isActive: boolean;
};

/** Baris tabel client beserta jumlah project aktifnya. */
export type ClientListItem = Client & { activeProjectCount: number };

export type ClientStatusFilter = "active" | "inactive";

/** Client yang masih punya project aktif tidak bisa dihapus; arsipkan project-nya dulu. */
export function assertClientDeletable(activeProjectCount: number): void {
  if (activeProjectCount > 0) throw new ClientInUseError(activeProjectCount);
}

/** Field yang dicatat di log aktivitas (semua isian + status aktif). */
export function clientSnapshot(client: Client): Record<string, unknown> {
  return {
    code: client.code,
    name: client.name,
    picName: client.picName,
    email: client.email,
    phone: client.phone,
    color: client.color,
    notes: client.notes,
    isActive: client.isActive,
  };
}
