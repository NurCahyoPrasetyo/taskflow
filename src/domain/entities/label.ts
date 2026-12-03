export const LABEL_NAME_MAX_LENGTH = 30;

/** Label tugas, misal bug, feature, deploy. Nama unik per workspace tanpa beda huruf besar/kecil. */
export type Label = {
  id: string;
  workspaceId: string;
  name: string;
  /** `#rrggbb` dari pilihan warna, atau null. */
  color: string | null;
};

/** Label beserta jumlah tugas (belum dihapus) yang memakainya. */
export type LabelWithUsage = Label & { taskCount: number };

export function sameLabelName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}
