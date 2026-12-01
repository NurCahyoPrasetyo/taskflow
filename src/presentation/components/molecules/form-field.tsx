import type { ComponentProps } from "react";
import { Input } from "../atoms/input";
import { Label } from "../atoms/label";

type FormFieldProps = ComponentProps<typeof Input> & {
  name: string;
  label: string;
  error?: string;
  hint?: string;
};

/** Label + input + pesan bantuan/error yang terhubung untuk pembaca layar. */
export function FormField({
  name,
  label,
  error,
  hint,
  // Id unik bila nama field sama dengan form lain yang mungkin masih ada di halaman.
  id = `field-${name}`,
  ...inputProps
}: FormFieldProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...inputProps}
      />
      {error ? (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
