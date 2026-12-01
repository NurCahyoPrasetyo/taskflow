import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Button } from "../atoms/button";
import { Icon } from "../atoms/icon";

type PaginationLinksProps = {
  page: number;
  hasNextPage: boolean;
  /** URL halaman ke-n, lengkap dengan filter yang sedang dipakai. */
  hrefFor: (page: number) => string;
};

/** Tombol Sebelumnya/Berikutnya untuk daftar panjang. */
export function PaginationLinks({
  page,
  hasNextPage,
  hrefFor,
}: PaginationLinksProps) {
  if (page <= 1 && !hasNextPage) return null;
  return (
    <nav
      aria-label="Halaman"
      className="flex items-center justify-between gap-2"
    >
      {page > 1 ? (
        <Button variant="outline" asChild>
          <Link href={hrefFor(page - 1)}>
            <Icon icon={ChevronLeft} />
            Sebelumnya
          </Link>
        </Button>
      ) : (
        <span />
      )}
      <span className="text-sm text-muted-foreground">Halaman {page}</span>
      {hasNextPage ? (
        <Button variant="outline" asChild>
          <Link href={hrefFor(page + 1)}>
            Berikutnya
            <Icon icon={ChevronRight} />
          </Link>
        </Button>
      ) : (
        <span />
      )}
    </nav>
  );
}
