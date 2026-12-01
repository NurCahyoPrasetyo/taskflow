import { cn } from "cn";

type FormAlertProps = {
  /** `error` diumumkan langsung ke pembaca layar; `success` diumumkan dengan sopan. */
  tone: "error" | "success";
  children: React.ReactNode;
};

/** Pesan untuk seluruh form, di atas field. */
export function FormAlert({ tone, children }: FormAlertProps) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-lg px-3 py-2 text-sm",
        tone === "error"
          ? "bg-destructive/10 text-destructive"
          : "bg-success text-success-foreground",
      )}
    >
      {children}
    </p>
  );
}
