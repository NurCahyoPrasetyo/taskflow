import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getOptionalUserContext } from "@/lib/request-context";
import { APP_HOME_PATH } from "@/lib/routes";
import { AuthCardLayout } from "@/presentation/components/templates/auth-card-layout";

async function RedirectIfSignedIn() {
  if (await getOptionalUserContext()) redirect(APP_HOME_PATH);
  return null;
}

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <AuthCardLayout>
      <Suspense>
        <RedirectIfSignedIn />
      </Suspense>
      {children}
    </AuthCardLayout>
  );
}
