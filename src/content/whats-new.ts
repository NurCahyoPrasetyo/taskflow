export type WhatsNewItemType = "baru" | "peningkatan" | "perbaikan";

export type WhatsNewItem = {
  type: WhatsNewItemType;
  text: string;
};

export type WhatsNewEntry = {
  version: string;
  /** Format YYYY-MM-DD. */
  date: string;
  title: string;
  /** Maksimal 5 poin, bahasa awam. */
  items: WhatsNewItem[];
};

// Entri terbaru di atas. Aturan isi: docs/03-guides/conventions.md#whats-new-untuk-pengguna
export const whatsNew: WhatsNewEntry[] = [
  {
    version: "0.3.0",
    date: "2026-11-30",
    title: "Daftar dan masuk",
    items: [
      { type: "baru", text: "Buat akun dengan nama, email, dan kata sandi." },
      { type: "baru", text: "Masuk dan keluar dari TaskFlow kapan saja." },
      {
        type: "peningkatan",
        text: "Pekerjaanmu hanya bisa dibuka setelah kamu masuk.",
      },
    ],
  },
  {
    version: "0.1.0",
    date: "2026-11-30",
    title: "TaskFlow mulai dibangun",
    items: [{ type: "baru", text: "Halaman awal TaskFlow sudah bisa dibuka." }],
  },
];
