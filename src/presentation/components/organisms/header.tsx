import Link from "next/link";
import type { QuickAddOptionsDto } from "@/application/dto/quick-add";
import { APP_HOME_PATH } from "@/lib/routes";
import { QuickAddBar } from "./quick-add-bar";
import { UserMenu, type UserMenuProps } from "./user-menu";

/**
 * Isi bar atas aplikasi: quick add dan menu user. Tanpa `user` (sesi masih dimuat) tampil
 * tempat avatar kosong; tanpa `quickAdd` kolom tambah tugas tidak ditampilkan.
 */
export function Header({
  user,
  quickAdd = null,
}: {
  user: UserMenuProps | null;
  quickAdd?: QuickAddOptionsDto | null;
}) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2">
      <Link
        href={APP_HOME_PATH}
        className="text-base font-semibold tracking-tight md:hidden"
      >
        TaskFlow
      </Link>
      <div className="flex min-w-0 flex-1 justify-center">
        {quickAdd ? <QuickAddBar options={quickAdd} /> : null}
      </div>
      {user ? (
        <UserMenu {...user} />
      ) : (
        <div className="size-9 rounded-full bg-muted" aria-hidden />
      )}
    </div>
  );
}
