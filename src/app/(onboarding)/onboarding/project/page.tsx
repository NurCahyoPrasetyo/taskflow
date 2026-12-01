import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getRequestContext } from "@/lib/request-context";
import { ONBOARDING_CLIENT_PATH } from "@/lib/routes";
import { OnboardingProjectForm } from "@/presentation/components/organisms/onboarding-project-form";
import {
  OnboardingFormFallback,
  OnboardingLayout,
} from "@/presentation/components/templates/onboarding-layout";

export const metadata: Metadata = { title: "Project pertama · TaskFlow" };

// Client dari langkah 2 dibawa lewat `?client=`; isinya divalidasi lagi oleh use case.
async function ProjectStep({
  searchParams,
}: Pick<PageProps<"/onboarding/project">, "searchParams">) {
  await getRequestContext();
  const { client } = await searchParams;
  if (typeof client !== "string" || !client) redirect(ONBOARDING_CLIENT_PATH);
  return <OnboardingProjectForm clientId={client} />;
}

export default function OnboardingProjectPage({
  searchParams,
}: PageProps<"/onboarding/project">) {
  return (
    <OnboardingLayout
      step={3}
      title="Buat project dan tugas pertama"
      description="Project berisi tugas-tugas untuk client tadi. Setelah ini kamu langsung masuk ke halaman Hari Ini."
    >
      <Suspense fallback={<OnboardingFormFallback />}>
        <ProjectStep searchParams={searchParams} />
      </Suspense>
    </OnboardingLayout>
  );
}
