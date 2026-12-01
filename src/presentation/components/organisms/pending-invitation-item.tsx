"use client";

import { useState, useTransition } from "react";
import type { PendingInvitationDto } from "@/application/dto/member";
import { revokeInvitationAction } from "../../actions/member";
import { Badge } from "../atoms/badge";
import { Button } from "../atoms/button";
import { DateText } from "../molecules/date-text";
import { FormAlert } from "../molecules/form-alert";

/** Satu undangan yang belum diterima; bisa dibatalkan (link langsung tidak berlaku). */
export function PendingInvitationItem({
  invitation,
}: {
  invitation: PendingInvitationDto;
}) {
  const [error, setError] = useState<string>();
  const [revoking, startRevoke] = useTransition();

  function revoke() {
    startRevoke(async () => {
      const result = await revokeInvitationAction(invitation.id);
      setError(result.error);
    });
  }

  return (
    <li className="flex flex-col gap-2 rounded-xl border p-4">
      {error ? <FormAlert tone="error">{error}</FormAlert> : null}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="truncate font-medium">{invitation.email}</p>
          <p className="text-sm text-muted-foreground">
            {invitation.roleName} · diundang {invitation.inviterName} ·{" "}
            {invitation.expired ? (
              "link sudah kedaluwarsa"
            ) : (
              <>
                berlaku sampai <DateText date={invitation.expiresAt} />
              </>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {invitation.expired ? (
            <Badge variant="destructive">Kedaluwarsa</Badge>
          ) : null}
          <Button
            type="button"
            variant="outline"
            disabled={revoking}
            onClick={revoke}
            aria-label={`Batalkan undangan ${invitation.email}`}
          >
            {revoking ? "Sedang membatalkan…" : "Batalkan"}
          </Button>
        </div>
      </div>
    </li>
  );
}
