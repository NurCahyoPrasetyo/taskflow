import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { listMembers } from "@/lib/container";
import { getRequestContext } from "@/lib/request-context";
import { Spinner } from "@/presentation/components/atoms/spinner";
import { InviteMemberForm } from "@/presentation/components/organisms/invite-member-form";
import { MemberItem } from "@/presentation/components/organisms/member-item";
import { PendingInvitationItem } from "@/presentation/components/organisms/pending-invitation-item";
import { PageLayout } from "@/presentation/components/templates/page-layout";

export const metadata: Metadata = { title: "Anggota · Pengaturan · TaskFlow" };

async function MemberSettings() {
  const ctx = await getRequestContext();
  const { members, invitations, roleOptions, canManage } =
    await listMembers().execute(ctx);

  return (
    <>
      {canManage ? (
        <section
          aria-labelledby="undang-anggota"
          className="flex max-w-xl flex-col gap-4 rounded-xl border p-4 md:p-6"
        >
          <div className="flex flex-col gap-1">
            <h2 id="undang-anggota" className="text-base font-medium">
              Undang anggota
            </h2>
            <p className="text-sm text-muted-foreground">
              Isi email dan pilih role. Kamu akan mendapat link untuk dikirim
              sendiri lewat WhatsApp atau email.
            </p>
          </div>
          <InviteMemberForm roleOptions={roleOptions} />
        </section>
      ) : null}
      {canManage ? (
        <section
          aria-labelledby="undangan-tertunda"
          className="flex max-w-xl flex-col gap-4"
        >
          <h2 id="undangan-tertunda" className="text-base font-medium">
            Undangan yang belum diterima
          </h2>
          {invitations.length > 0 ? (
            <ul className="flex flex-col gap-3">
              {invitations.map((invitation) => (
                <PendingInvitationItem
                  key={invitation.id}
                  invitation={invitation}
                />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Tidak ada. Semua undangan sudah diterima atau dibatalkan.
            </p>
          )}
        </section>
      ) : null}
      <section
        aria-labelledby="daftar-anggota"
        className="flex max-w-xl flex-col gap-4"
      >
        <h2 id="daftar-anggota" className="text-base font-medium">
          Anggota ({members.filter((m) => m.status === "active").length} aktif)
        </h2>
        {canManage ? null : (
          <p className="text-sm text-muted-foreground">
            Hanya anggota dengan akses &ldquo;Kelola anggota &amp; role&rdquo;
            yang bisa mengundang dan mengubah anggota.
          </p>
        )}
        <ul className="flex flex-col gap-3">
          {members.map((member) => (
            <MemberItem
              key={member.id}
              member={member}
              roleOptions={roleOptions}
              canManage={canManage}
            />
          ))}
        </ul>
      </section>
    </>
  );
}

export default function MembersPage() {
  return (
    <PageLayout
      title="Anggota"
      description={
        <>
          Undang orang ke workspace dan atur role mereka.{" "}
          <Link href="/settings" className="underline underline-offset-4">
            Kembali ke Pengaturan
          </Link>
        </>
      }
    >
      <Suspense fallback={<Spinner />}>
        <MemberSettings />
      </Suspense>
    </PageLayout>
  );
}
