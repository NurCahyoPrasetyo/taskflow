"use client";

import { useState, useTransition } from "react";
import { acceptInvitationAction } from "../../actions/member";
import { Button } from "../atoms/button";
import { FormAlert } from "../molecules/form-alert";

/** Tombol bergabung di halaman undangan; berhasil → pindah ke Hari Ini. */
export function AcceptInvitationButton({
  token,
  workspaceName,
}: {
  token: string;
  workspaceName: string;
}) {
  const [error, setError] = useState<string>();
  const [joining, startJoin] = useTransition();

  function join() {
    startJoin(async () => {
      const result = await acceptInvitationAction(token);
      setError(result?.error);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {error ? <FormAlert tone="error">{error}</FormAlert> : null}
      <Button type="button" size="lg" disabled={joining} onClick={join}>
        {joining ? "Sedang bergabung…" : `Gabung ke ${workspaceName}`}
      </Button>
    </div>
  );
}
