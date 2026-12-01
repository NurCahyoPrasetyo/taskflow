import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getInvitation } from "@/lib/container";
import { getOptionalUserContext } from "@/lib/request-context";
import {
  APP_HOME_PATH,
  invitePath,
  LOGIN_PATH,
  REGISTER_PATH,
} from "@/lib/routes";
import { signOutToInviteAction } from "@/presentation/actions/auth";
import { Button } from "@/presentation/components/atoms/button";
import { Spinner } from "@/presentation/components/atoms/spinner";
import { DateText } from "@/presentation/components/molecules/date-text";
import { AcceptInvitationButton } from "@/presentation/components/organisms/accept-invitation-button";
import { invitationUnavailableMessage } from "@/presentation/errors/domain-message";

export const metadata: Metadata = { title: "Undangan · TaskFlow" };

function Notice({ title, children }: { title: string; children: string }) {
  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="text-sm text-muted-foreground">{children}</p>
      <Link
        href={APP_HOME_PATH}
        className="text-sm font-medium underline underline-offset-4"
      >
        Buka TaskFlow
      </Link>
    </div>
  );
}

async function Invitation({
  params,
}: Pick<PageProps<"/invite/[token]">, "params">) {
  const { token } = await params;
  const invitation = await getInvitation().execute({ token });
  if (!invitation) {
    return (
      <Notice title="Link undangan tidak dikenal">
        Periksa lagi link-nya, atau minta link baru ke admin workspace.
      </Notice>
    );
  }
  if (invitation.state !== "pending") {
    return (
      <Notice title="Undangan tidak bisa dipakai">
        {invitationUnavailableMessage(invitation.state)}
      </Notice>
    );
  }

  const ctx = await getOptionalUserContext();
  const path = invitePath(token);
  const next = `?next=${encodeURIComponent(path)}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold">
          Gabung ke {invitation.workspaceName}
        </h1>
        <p className="text-sm text-muted-foreground">
          {invitation.inviterName} mengundang{" "}
          <span className="font-medium text-foreground">
            {invitation.email}
          </span>{" "}
          sebagai {invitation.roleName}. Berlaku sampai{" "}
          <DateText date={invitation.expiresAt} />.
        </p>
      </div>
      {!ctx ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            Daftar atau masuk dengan email {invitation.email} untuk bergabung.
          </p>
          <Button asChild size="lg">
            <Link href={`${REGISTER_PATH}${next}`}>Daftar akun baru</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href={`${LOGIN_PATH}${next}`}>Saya sudah punya akun</Link>
          </Button>
        </div>
      ) : ctx.user.email.toLowerCase() !== invitation.email.toLowerCase() ? (
        <form
          action={signOutToInviteAction.bind(null, path)}
          className="flex flex-col gap-3"
        >
          <p role="alert" className="text-sm text-destructive">
            Kamu sedang masuk sebagai {ctx.user.email}. Undangan ini untuk{" "}
            {invitation.email}. Keluar dulu, lalu masuk atau daftar dengan email
            yang diundang.
          </p>
          <Button type="submit" variant="outline">
            Keluar dan ganti akun
          </Button>
        </form>
      ) : (
        <AcceptInvitationButton
          token={token}
          workspaceName={invitation.workspaceName}
        />
      )}
    </div>
  );
}

export default function InvitePage({ params }: PageProps<"/invite/[token]">) {
  return (
    <Suspense fallback={<Spinner />}>
      <Invitation params={params} />
    </Suspense>
  );
}
