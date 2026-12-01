import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { listRoles } from "@/lib/container";
import { getRequestContext } from "@/lib/request-context";
import { Spinner } from "@/presentation/components/atoms/spinner";
import { CreateRoleForm } from "@/presentation/components/organisms/create-role-form";
import { CustomRoleItem } from "@/presentation/components/organisms/custom-role-item";
import { RolePermissionTable } from "@/presentation/components/organisms/role-permission-table";
import { PageLayout } from "@/presentation/components/templates/page-layout";

export const metadata: Metadata = { title: "Role · Pengaturan · TaskFlow" };

async function RoleSettings() {
  const ctx = await getRequestContext();
  const { roles, canManage } = await listRoles().execute(ctx);
  const customRoles = roles.filter((role) => !role.isSystem);

  return (
    <>
      <section aria-labelledby="akses-role" className="flex flex-col gap-4">
        <h2 id="akses-role" className="text-base font-medium">
          Akses tiap role
        </h2>
        {canManage ? null : (
          <p className="text-sm text-muted-foreground">
            Kamu bisa melihat akses tiap role. Hanya anggota dengan akses
            &ldquo;Kelola anggota &amp; role&rdquo; yang bisa mengubahnya.
          </p>
        )}
        <RolePermissionTable roles={roles} canManage={canManage} />
      </section>
      {canManage ? (
        <section
          aria-labelledby="role-custom"
          className="flex max-w-xl flex-col gap-4"
        >
          <h2 id="role-custom" className="text-base font-medium">
            Role buatan sendiri
          </h2>
          {customRoles.length > 0 ? (
            <ul className="flex flex-col gap-3">
              {customRoles.map((role) => (
                <CustomRoleItem key={role.id} role={role} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Belum ada. Tambahkan role bila Owner, Admin, dan Member belum
              cukup.
            </p>
          )}
          <CreateRoleForm />
        </section>
      ) : null}
    </>
  );
}

export default function RolesPage() {
  return (
    <PageLayout
      title="Role"
      description={
        <>
          Atur apa saja yang boleh dilakukan tiap role.{" "}
          <Link href="/settings" className="underline underline-offset-4">
            Kembali ke Pengaturan
          </Link>
        </>
      }
    >
      <Suspense fallback={<Spinner />}>
        <RoleSettings />
      </Suspense>
    </PageLayout>
  );
}
