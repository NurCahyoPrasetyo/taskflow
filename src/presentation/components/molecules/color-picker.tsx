import { CLIENT_COLORS } from "@/domain/entities/client";
import { CLIENT_COLOR_LABELS, ClientColorDot } from "./client-code-badge";

type ColorPickerProps = {
  /** Awalan id agar unik antar-form, misal `client` → `client-color-error`. */
  idPrefix: string;
  /** Warna terpilih (`#rrggbb`) atau kosong. */
  defaultValue: string;
  error?: string;
};

/**
 * Pilihan warna (radio `name="color"`) dari `CLIENT_COLORS`, plus "Tanpa warna". Warna lama
 * di luar daftar tetap ditampilkan agar tidak hilang saat disimpan ulang.
 */
export function ColorPicker({
  idPrefix,
  defaultValue,
  error,
}: ColorPickerProps) {
  const color = defaultValue.toLowerCase();
  const options: string[] = [...CLIENT_COLORS];
  if (color && !options.includes(color)) options.push(color);
  const errorId = `${idPrefix}-color-error`;

  return (
    <fieldset
      className="flex flex-col gap-2"
      aria-describedby={error ? errorId : undefined}
    >
      <legend className="mb-2 text-sm font-medium">Warna</legend>
      <div className="flex flex-wrap gap-2">
        <ColorOption value="" label="Tanpa warna" defaultColor={color} />
        {options.map((option) => (
          <ColorOption
            key={option}
            value={option}
            label={
              CLIENT_COLOR_LABELS[option as keyof typeof CLIENT_COLOR_LABELS] ??
              "Warna lain"
            }
            defaultColor={color}
          />
        ))}
      </div>
      {error ? (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

function ColorOption({
  value,
  label,
  defaultColor,
}: {
  value: string;
  label: string;
  defaultColor: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1 text-sm has-checked:border-ring has-checked:ring-2 has-checked:ring-ring/50 has-focus-visible:ring-3 has-focus-visible:ring-ring">
      <input
        type="radio"
        name="color"
        value={value}
        defaultChecked={value === defaultColor}
        className="sr-only"
      />
      <ClientColorDot color={value || null} />
      {label}
    </label>
  );
}
