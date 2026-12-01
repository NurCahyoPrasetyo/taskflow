"use client";

import { useState, useTransition } from "react";
import type { MemberDto, RoleOptionDto } from "@/application/dto/member";
import {
  changeMemberRoleAction,
  setMemberStatusAction,
  type MemberActionResult,
} from "../../actions/member";
import { memberRuleMessage } from "../../errors/domain-message";
import { Badge } from "../atoms/badge";
import { Button } from "../atoms/button";
import { Label } from "../atoms/label";
import { NativeSelect } from "../atoms/native-select";
import { FormAlert } from "../molecules/form-alert";

type MemberItemProps = {
  member: MemberDto;
  roleOptions: RoleOptionDto[];
  /** User boleh mengubah anggota (`member.manage`). */
  canManage: boolean;
};

/** Satu anggota: nama, email, role, status; ubah role dan nonaktifkan bila boleh. */
export function MemberItem({
  member,
  roleOptions,
  canManage,
}: MemberItemProps) {
  const [result, setResult] = useState<MemberActionResult>({});
  const [pending, startTransition] = useTransition();
  const [roleId, setRoleId] = useState(member.roleId);
  const active = member.status === "active";
  const selectId = `member-role-${member.id}`;
  // Role saat ini tidak ada di pilihan (misal Owner bagi Admin) → tampil sebagai teks saja.
  const canPickRole =
    canManage &&
    member.roleChangeBlocker === null &&
    roleOptions.some((role) => role.id === member.roleId);
  const blockers = [
    ...new Set([member.roleChangeBlocker, member.statusChangeBlocker]),
  ].filter((rule) => rule !== null);

  function run(work: () => Promise<MemberActionResult>) {
    startTransition(async () => setResult(await work()));
  }

  return (
    <li className="flex flex-col gap-3 rounded-xl border p-4">
      {result.error ? <FormAlert tone="error">{result.error}</FormAlert> : null}
      {result.success ? (
        <FormAlert tone="success">{result.success}</FormAlert>
      ) : null}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="truncate font-medium">
            {member.name}
            {member.isSelf ? (
              <span className="font-normal text-muted-foreground"> (kamu)</span>
            ) : null}
          </p>
          <p className="truncate text-sm text-muted-foreground">
            {member.email}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary">{member.roleName}</Badge>
          {active ? null : <Badge variant="destructive">Nonaktif</Badge>}
        </div>
      </div>

      {canManage ? (
        <div className="flex flex-wrap items-end gap-2">
          {canPickRole ? (
            <>
              <div className="flex min-w-40 flex-col gap-1.5">
                <Label htmlFor={selectId}>Role {member.name}</Label>
                <NativeSelect
                  id={selectId}
                  value={roleId}
                  onChange={(event) => setRoleId(event.target.value)}
                >
                  {roleOptions.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={pending || roleId === member.roleId}
                onClick={() =>
                  run(() => changeMemberRoleAction(member.id, roleId))
                }
              >
                Simpan role
              </Button>
            </>
          ) : null}
          <Button
            type="button"
            variant={active ? "destructive" : "outline"}
            disabled={pending || member.statusChangeBlocker !== null}
            onClick={() =>
              run(() =>
                setMemberStatusAction(
                  member.id,
                  active ? "inactive" : "active",
                ),
              )
            }
            aria-label={`${active ? "Nonaktifkan" : "Aktifkan lagi"} ${member.name}`}
          >
            {active ? "Nonaktifkan" : "Aktifkan lagi"}
          </Button>
        </div>
      ) : null}

      {canManage && blockers.length > 0 ? (
        <p className="text-sm text-muted-foreground">
          {blockers.map(memberRuleMessage).join(" ")}
        </p>
      ) : null}
      {active ? null : (
        <p className="text-sm text-muted-foreground">
          Tidak bisa membuka workspace ini sampai diaktifkan lagi. Tugas dan
          riwayatnya tetap tersimpan.
        </p>
      )}
    </li>
  );
}
