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
    version: "0.13.0",
    date: "2026-12-03",
    title: "Tambah tugas secepat mengetik",
    items: [
      {
        type: "baru",
        text: "Kolom Tambah tugas cepat di bagian atas setiap halaman: tulis satu baris, tekan Enter, selesai. Tekan N dari mana saja untuk langsung mengetik.",
      },
      {
        type: "baru",
        text: 'Tulis kode client atau nama project di depan, misal "bsc perbaiki PDF", dan tugas langsung masuk ke project itu. Tidak dikenali? Pilih project-nya dari daftar.',
      },
      {
        type: "baru",
        text: "Tambahan opsional di baris yang sama: !p1 untuk prioritas, #bug untuk label, @besok atau @25-12 untuk tenggat. Hasilnya terlihat dulu sebelum disimpan.",
      },
      {
        type: "peningkatan",
        text: "Saat membuka halaman project, tugas dari kolom cepat otomatis masuk ke project itu.",
      },
    ],
  },
  {
    version: "0.12.0",
    date: "2026-12-01",
    title: "Catat dan selesaikan tugas",
    items: [
      {
        type: "baru",
        text: "Tambah tugas di halaman project, lalu buka tugasnya untuk mengisi deskripsi, prioritas, tenggat, penanggung jawab, dan label.",
      },
      {
        type: "baru",
        text: "Pindahkan tugas dari Belum mulai sampai Selesai. Salah pilih? Tekan Urungkan di pesan yang muncul.",
      },
      {
        type: "baru",
        text: "Pecah tugas jadi checklist kecil yang bisa dicentang dan diurutkan.",
      },
      {
        type: "baru",
        text: 'Tugas yang lewat tenggat ditandai "Terlambat", dan tugas yang lama tertahan ditandai "Tertunda" beserta jumlah harinya.',
      },
      {
        type: "peningkatan",
        text: "Buat label seperti bug atau deploy di Pengaturan → Label. Tugas yang terhapus bisa dikembalikan dengan Urungkan.",
      },
    ],
  },
  {
    version: "0.11.0",
    date: "2026-12-01",
    title: "Project untuk setiap client",
    items: [
      {
        type: "baru",
        text: "Buat project dari menu Project atau langsung dari halaman client, lengkap dengan deskripsi, warna, dan link repo, stage, serta production.",
      },
      {
        type: "baru",
        text: 'Beri project nama lain, misal "Boos" atau "BOSS", supaya sebutan lama tetap dikenali. Nama lain tidak bisa dipakai dua project.',
      },
      {
        type: "baru",
        text: "Setiap project punya halaman sendiri berisi info project, anggota, dan riwayat perubahannya.",
      },
      {
        type: "baru",
        text: "Tambahkan anggota ke project agar mereka bisa membukanya walaupun tidak boleh melihat semua project.",
      },
      {
        type: "peningkatan",
        text: "Project yang sudah selesai bisa diarsipkan, dan hapus project bisa diurungkan.",
      },
    ],
  },
  {
    version: "0.10.0",
    date: "2026-12-01",
    title: "Data client dalam satu tempat",
    items: [
      {
        type: "baru",
        text: "Menu Client kini berisi daftar semua klien lengkap dengan PIC, email, telepon, warna, dan catatan.",
      },
      {
        type: "baru",
        text: "Cari klien dari kode, nama, atau nama PIC, dan saring yang masih aktif atau sudah tidak aktif.",
      },
      {
        type: "baru",
        text: "Tambah dan ubah klien langsung dari panel di samping, tanpa pindah halaman.",
      },
      {
        type: "baru",
        text: "Buka satu klien untuk melihat project-nya dan riwayat perubahannya.",
      },
      {
        type: "peningkatan",
        text: "Klien yang sudah tidak bekerja sama bisa dinonaktifkan tanpa kehilangan datanya, dan hapus klien bisa diurungkan.",
      },
    ],
  },
  {
    version: "0.9.0",
    date: "2026-12-01",
    title: "Ajak tim ke workspace",
    items: [
      {
        type: "baru",
        text: "Undang orang lewat Pengaturan → Anggota: isi email, pilih role, lalu salin link-nya dan kirim lewat WhatsApp atau email.",
      },
      {
        type: "baru",
        text: "Yang diundang cukup membuka link, daftar atau masuk, lalu langsung bergabung dengan role yang kamu pilih.",
      },
      {
        type: "baru",
        text: "Ubah role anggota, atau nonaktifkan anggota yang sudah tidak ikut. Tugas dan riwayatnya tetap tersimpan.",
      },
      {
        type: "peningkatan",
        text: "Link undangan berlaku 7 hari dan bisa dibatalkan kapan saja.",
      },
    ],
  },
  {
    version: "0.8.0",
    date: "2026-12-01",
    title: "Atur akses tiap role",
    items: [
      {
        type: "baru",
        text: "Atur apa saja yang boleh dilakukan Admin dan Member di Pengaturan → Role, cukup dengan mencentang.",
      },
      {
        type: "baru",
        text: "Buat role sendiri, misal Freelancer, dengan akses yang kamu pilih.",
      },
      {
        type: "baru",
        text: 'Matikan "Lihat semua project" agar anggota hanya melihat project tempat ia ditambahkan.',
      },
      {
        type: "peningkatan",
        text: "Daftar project kini punya menu sendiri di samping.",
      },
    ],
  },
  {
    version: "0.7.0",
    date: "2026-12-01",
    title: "Riwayat aktivitas",
    items: [
      {
        type: "baru",
        text: "Lihat siapa mengubah apa dan kapan di menu Aktivitas.",
      },
      {
        type: "baru",
        text: "Saring aktivitas berdasarkan anggota, jenis data, aksi, atau tanggal.",
      },
      {
        type: "baru",
        text: "Riwayat perubahan workspace tampil di menu Pengaturan.",
      },
      {
        type: "peningkatan",
        text: "Waktu masuk dan keluar akun ikut tercatat.",
      },
    ],
  },
  {
    version: "0.6.0",
    date: "2026-11-30",
    title: "Workspace dan panduan awal",
    items: [
      {
        type: "baru",
        text: "Setelah daftar, kamu dipandu 3 langkah singkat: beri nama workspace, tambah client pertama, lalu buat project dan tugas pertama.",
      },
      {
        type: "baru",
        text: "Langkah client dan project boleh dilewati dan diisi nanti.",
      },
      {
        type: "baru",
        text: "Ubah nama workspace kapan saja di menu Pengaturan; namanya tampil di menu samping.",
      },
      {
        type: "perbaikan",
        text: "Isian di halaman Masuk tidak lagi hilang saat halaman baru selesai dimuat.",
      },
    ],
  },
  {
    version: "0.5.0",
    date: "2026-11-30",
    title: "Kabar pembaruan",
    items: [
      {
        type: "baru",
        text: "Halaman What's New berisi daftar perubahan di setiap versi TaskFlow.",
      },
      {
        type: "baru",
        text: "Titik di menu What's New menandakan ada pembaruan yang belum kamu baca.",
      },
    ],
  },
  {
    version: "0.4.0",
    date: "2026-11-30",
    title: "Tampilan baru dan mode gelap",
    items: [
      {
        type: "baru",
        text: "Menu di samping untuk pindah ke Hari Ini, Board, Kalender, Laporan, dan lainnya.",
      },
      {
        type: "baru",
        text: "Pilih tampilan terang, gelap, atau ikuti pengaturan perangkat dari menu akun.",
      },
      {
        type: "peningkatan",
        text: "Nyaman dipakai di HP: menu bisa dibuka dari tombol di kiri atas.",
      },
      {
        type: "peningkatan",
        text: "Warna dan tulisan lebih mudah dibaca di kedua tampilan.",
      },
    ],
  },
  {
    version: "0.3.1",
    date: "2026-11-30",
    title: "Data lebih terlindungi",
    items: [
      {
        type: "perbaikan",
        text: "Data pekerjaanmu kini hanya bisa dibuka lewat TaskFlow.",
      },
    ],
  },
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
    version: "0.2.0",
    date: "2026-11-30",
    title: "Tempat menyimpan pekerjaan",
    items: [
      {
        type: "baru",
        text: "Tempat penyimpanan client, project, dan task sudah disiapkan.",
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

/** Versi What's New terbaru; badge di menu muncul bila user belum membukanya. */
export const latestWhatsNewVersion = whatsNew[0]!.version;
