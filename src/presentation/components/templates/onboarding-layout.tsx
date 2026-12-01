import type { ReactNode } from "react";
import { Spinner } from "../atoms/spinner";
import { OnboardingSteps } from "../molecules/onboarding-steps";

type OnboardingLayoutProps = {
  /** Langkah ke berapa (mulai 1). */
  step: number;
  title: string;
  description: string;
  children: ReactNode;
};

/** Kerangka satu langkah onboarding: penanda langkah, judul, lalu form. */
export function OnboardingLayout({
  step,
  title,
  description,
  children,
}: OnboardingLayoutProps) {
  return (
    <div className="flex flex-col gap-6">
      <OnboardingSteps current={step} />
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}

/** Tampilan sementara selama form langkah onboarding menunggu data sesi. */
export function OnboardingFormFallback() {
  return (
    <div className="flex justify-center py-8">
      <Spinner />
    </div>
  );
}
