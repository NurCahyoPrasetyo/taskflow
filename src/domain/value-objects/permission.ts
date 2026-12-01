/**
 * Kode permission yang bisa diberikan ke role. Daftar ini satu-satunya sumber kebenaran;
 * kolom `role.permissions` hanya menyimpan kode dari sini. Arti tiap kode: prd.md#role--permission.
 */
export const PERMISSIONS = [
  "workspace.manage",
  "member.manage",
  "client.manage",
  "project.manage",
  "project.view_all",
  "task.create",
  "task.update",
  "task.delete_any",
  "report.view_all",
  "data.transfer",
  "activity.view_all",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export function isPermission(value: string): value is Permission {
  return (PERMISSIONS as readonly string[]).includes(value);
}
