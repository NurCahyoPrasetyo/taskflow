import { ForbiddenError, NotFoundError } from "@/domain/errors/domain-error";

const NOT_FOUND_MESSAGES: Record<string, string> = {
  client: "Client tidak ditemukan. Mungkin sudah dihapus.",
  project: "Project tidak ditemukan. Mungkin sudah dihapus.",
  workspace: "Workspace tidak ditemukan.",
};

/**
 * Pesan bahasa awam untuk error domain yang umum, atau null bila error tidak dikenal
 * (biarkan dilempar agar tercatat). Error khusus form, misal kode dobel, ditangani di action.
 */
export function domainErrorMessage(error: unknown): string | null {
  if (error instanceof ForbiddenError) {
    return "Kamu tidak punya akses untuk melakukan ini. Minta Owner atau Admin workspace untuk memberi akses.";
  }
  if (error instanceof NotFoundError) {
    return NOT_FOUND_MESSAGES[error.entity] ?? "Data tidak ditemukan.";
  }
  return null;
}
