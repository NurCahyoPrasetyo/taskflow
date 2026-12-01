import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getOptionalRequestContext } from "@/lib/request-context";
import { APP_HOME_PATH } from "@/lib/routes";
import { OnboardingWorkspaceForm } from "@/presentation/components/organisms/onboarding-workspace-form";
import {
  OnboardingFormFallback,
  OnboardingLayout,
} from "@/presentation/components/templates/onboarding-layout";

export const metadata: Metadata = { title: "Mulai · TaskFlow" };

// User yang sudah punya workspace tidak perlu membuat lagi.
async function WorkspaceStep() {
  if (await getOptionalRequestContext()) redirect(APP_HOME_PATH);
  return <OnboardingWorkspaceForm />;
}

export default function OnboardingWorkspacePage() {
  return (
    <OnboardingLayout
      step={1}
      title="Selamat datang! Beri nama workspace-mu"
      description="Workspace adalah tempat semua client, project, dan tugasmu disimpan."
    >
      <Suspense fallback={<OnboardingFormFallback />}>
        <WorkspaceStep />
      </Suspense>
    </OnboardingLayout>
  );
}
