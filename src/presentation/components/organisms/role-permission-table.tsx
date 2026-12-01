"use client";

import { useState, useTransition } from "react";
import type { RoleDto } from "@/application/dto/role";
import {
  PERMISSIONS,
  type Permission,
} from "@/domain/value-objects/permission";
import {
  saveRolePermissionsAction,
  type RoleActionResult,
} from "../../actions/role";
import { Button } from "../atoms/button";
import { Checkbox } from "../atoms/checkbox";
import { FormAlert } from "../molecules/form-alert";
import { PERMISSION_LABELS } from "../molecules/permission-labels";

type RolePermissionTableProps = {
  roles: RoleDto[];
  /** Tanpa akses, centang hanya ditampilkan. Tetap dicek ulang di server. */
  canManage: boolean;
};

type Grants = Record<string, readonly Permission[]>;

const grantsOf = (roles: RoleDto[]): Grants =>
  Object.fromEntries(roles.map((role) => [role.id, role.permissions]));

const sameGrants = (a: readonly Permission[], b: readonly Permission[]) =>
  a.length === b.length && a.every((code) => b.includes(code));

/**
 * Tabel centang permission per role. Perubahan dikumpulkan lalu disimpan sekali; kolom
 * Owner selalu tercentang dan terkunci.
 */
export function RolePermissionTable({
  roles,
  canManage,
}: RolePermissionTableProps) {
  const [saved, setSaved] = useState(() => grantsOf(roles));
  const [grants, setGrants] = useState(saved);
  const [result, setResult] = useState<RoleActionResult>({});
  const [pending, startTransition] = useTransition();

  const changedRoles = roles.filter(
    (role) => !sameGrants(grants[role.id] ?? [], saved[role.id] ?? []),
  );

  function toggle(roleId: string, code: Permission, checked: boolean) {
    setResult({});
    setGrants((current) => {
      const codes = current[roleId] ?? [];
      const next = checked
        ? [...codes, code]
        : codes.filter((existing) => existing !== code);
      // Urutan mengikuti daftar permission agar mudah dibandingkan.
      return {
        ...current,
        [roleId]: PERMISSIONS.filter((p) => next.includes(p)),
      };
    });
  }

  function save() {
    const changes = changedRoles.map((role) => ({
      roleId: role.id,
      permissions: [...(grants[role.id] ?? [])],
    }));
    startTransition(async () => {
      const response = await saveRolePermissionsAction(changes);
      setResult(response);
      if (!response.error) setSaved(grants);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {result.error ? <FormAlert tone="error">{result.error}</FormAlert> : null}
      {result.success ? (
        <FormAlert tone="success">{result.success}</FormAlert>
      ) : null}
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[36rem] border-collapse text-sm">
          <caption className="sr-only">Akses tiap role</caption>
          <thead>
            <tr className="border-b bg-muted/50">
              <th
                scope="col"
                className="sticky left-0 bg-muted px-3 py-2 text-left font-medium"
              >
                Akses
              </th>
              {roles.map((role) => (
                <th
                  key={role.id}
                  scope="col"
                  className="px-3 py-2 text-center font-medium"
                >
                  <span className="block">{role.name}</span>
                  <span className="block text-xs font-normal text-muted-foreground">
                    {role.memberCount} anggota
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PERMISSIONS.map((code) => {
              const { label, description } = PERMISSION_LABELS[code];
              return (
                <tr key={code} className="border-b last:border-b-0">
                  <th
                    scope="row"
                    className="sticky left-0 max-w-64 bg-background px-3 py-2 text-left font-normal"
                  >
                    <span className="block font-medium">{label}</span>
                    <span className="block text-xs text-muted-foreground">
                      {description}
                    </span>
                  </th>
                  {roles.map((role) => (
                    <td key={role.id} className="px-3 py-2 text-center">
                      <Checkbox
                        className="mx-auto"
                        aria-label={`${label} untuk ${role.name}`}
                        checked={
                          role.isOwner || (grants[role.id] ?? []).includes(code)
                        }
                        disabled={!canManage || role.isOwner || pending}
                        onCheckedChange={(checked) =>
                          toggle(role.id, code, checked === true)
                        }
                      />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-muted-foreground">
        Owner selalu bisa melakukan semuanya dan aksesnya tidak bisa diubah.
      </p>
      {canManage ? (
        <Button
          type="button"
          className="self-start"
          disabled={pending || changedRoles.length === 0}
          onClick={save}
        >
          {pending ? "Sedang menyimpan…" : "Simpan perubahan"}
        </Button>
      ) : null}
    </div>
  );
}
