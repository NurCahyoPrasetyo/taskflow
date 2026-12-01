import { Check } from "lucide-react";
import { cn } from "cn";
import { Icon } from "../atoms/icon";

export const ONBOARDING_STEPS = [
  "Workspace",
  "Client pertama",
  "Project & tugas",
] as const;

/** Penanda langkah onboarding. `current` dimulai dari 1. */
export function OnboardingSteps({ current }: { current: number }) {
  return (
    <ol
      aria-label={`Langkah ${current} dari ${ONBOARDING_STEPS.length}`}
      className="flex items-center gap-2 text-xs"
    >
      {ONBOARDING_STEPS.map((label, index) => {
        const step = index + 1;
        const done = step < current;
        const active = step === current;
        return (
          <li
            key={label}
            aria-current={active ? "step" : undefined}
            className={cn(
              "flex flex-1 items-center gap-1.5",
              active ? "font-medium text-foreground" : "text-muted-foreground",
            )}
          >
            <span
              className={cn(
                "flex size-5 shrink-0 items-center justify-center rounded-full border text-[0.7rem]",
                (done || active) &&
                  "border-primary bg-primary text-primary-foreground",
              )}
            >
              {done ? <Icon icon={Check} className="size-3" /> : step}
            </span>
            <span className="truncate">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
