import type { ComponentProps } from "react";
import { Search } from "lucide-react";
import { cn } from "cn";
import { Icon } from "../atoms/icon";
import { Input } from "../atoms/input";
import { Kbd, KbdGroup } from "../atoms/kbd";

type SearchBoxProps = Omit<ComponentProps<typeof Input>, "type"> & {
  /** Label untuk pembaca layar; juga dipakai sebagai placeholder bila tidak diisi. */
  label?: string;
  /** Tombol pintasan yang ditampilkan di kanan, misal ["Ctrl", "K"]. */
  shortcut?: string[];
};

export function SearchBox({
  label = "Cari",
  shortcut,
  placeholder,
  className,
  ...props
}: SearchBoxProps) {
  return (
    <div className={cn("relative flex items-center", className)}>
      <Icon
        icon={Search}
        className="pointer-events-none absolute left-2.5 text-muted-foreground"
      />
      <Input
        type="search"
        aria-label={label}
        placeholder={placeholder ?? `${label}…`}
        className={cn("pl-8", shortcut && "pr-16")}
        {...props}
      />
      {shortcut ? (
        <KbdGroup className="absolute right-2" aria-hidden>
          {shortcut.map((key) => (
            <Kbd key={key}>{key}</Kbd>
          ))}
        </KbdGroup>
      ) : null}
    </div>
  );
}
