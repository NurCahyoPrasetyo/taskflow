import type { LucideIcon, LucideProps } from "lucide-react";
import { cn } from "cn";

type IconProps = Omit<LucideProps, "ref"> & {
  icon: LucideIcon;
  /** Isi bila ikon berdiri sendiri tanpa teks; tanpa label ikon disembunyikan dari pembaca layar. */
  label?: string;
};

/** Ikon lucide dengan ukuran seragam dan aksesibilitas yang benar. */
export function Icon({
  icon: Component,
  label,
  className,
  ...props
}: IconProps) {
  return (
    <Component
      data-slot="icon"
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
      className={cn("size-4 shrink-0", className)}
      {...props}
    />
  );
}
