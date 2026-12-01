import type { Metadata } from "next";
import { Suspense } from "react";
import { getRequestContext } from "@/lib/request-context";
import { OnboardingClientForm } from "@/presentation/components/organisms/onboarding-client-form";
import {
  OnboardingFormFallback,
  OnboardingLayout,
} from "@/presentation/components/templates/onboarding-layout";

export const metadata: Metadata = { title: "Client pertama · TaskFlow" };

// Tanpa workspace diarahkan kembali ke langkah 1.
async function ClientStep() {
  await getRequestContext();
  return <OnboardingClientForm />;
}

export default function OnboardingClientPage() {
  return (
    <OnboardingLayout
      step={2}
      title="Tambahkan client pertama"
      description="Setiap project dikelompokkan per client, sehingga laporan per client mudah dibuat."
    >
      <Suspense fallback={<OnboardingFormFallback />}>
        <ClientStep />
      </Suspense>
    </OnboardingLayout>
  );
}
