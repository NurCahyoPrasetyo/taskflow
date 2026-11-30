/**
 * Menjalankan `work` di dalam satu transaksi database. Repository dan ActivityLogger
 * yang dipanggil di dalam `work` otomatis memakai transaksi yang sama; bila `work`
 * melempar error, semua perubahan dibatalkan. Panggilan bersarang ikut transaksi luar.
 */
export interface TransactionRunner {
  run<T>(work: () => Promise<T>): Promise<T>;
}
