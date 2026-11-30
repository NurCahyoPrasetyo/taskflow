import Link from "next/link";
import { APP_HOME_PATH } from "@/lib/routes";
import { UserMenu, type UserMenuProps } from "./user-menu";

/** Isi bar atas aplikasi. Tanpa `user` (sesi masih dimuat) tampil tempat avatar kosong. */
export function Header({ user }: { user: UserMenuProps | null }) {
  return (
    <div className="flex flex-1 items-center justify-between gap-2">
      <Link
        href={APP_HOME_PATH}
        className="text-base font-semibold tracking-tight md:invisible"
      >
        TaskFlow
      </Link>
      {user ? (
        <UserMenu {...user} />
      ) : (
        <div className="size-9 rounded-full bg-muted" aria-hidden />
      )}
    </div>
  );
}
