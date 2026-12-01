"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import type { ClientDetailDto } from "@/application/dto/client";
import { CLIENTS_PATH } from "@/lib/routes";
import {
  deleteClientAction,
  restoreClientAction,
  setClientStatusAction,
  type ClientActionResult,
} from "../../actions/client";
import { useUndoToast } from "../../hooks/use-undo-toast";
import { Button } from "../atoms/button";
import { FormAlert } from "../molecules/form-alert";
import { ClientFormSheet } from "./client-form-sheet";

/**
 * Tombol di detail client: ubah, nonaktifkan/aktifkan lagi, dan hapus. Hapus bisa diurungkan
 * lewat toast, jadi tanpa dialog konfirmasi.
 */
export function ClientActions({ client }: { client: ClientDetailDto }) {
  const router = useRouter();
  const showUndo = useUndoToast();
  const [result, setResult] = useState<ClientActionResult>({});
  const [pending, startTransition] = useTransition();

  function toggleStatus() {
    startTransition(async () => {
      setResult(await setClientStatusAction(client.id, !client.isActive));
    });
  }

  function remove() {
    startTransition(async () => {
      const deleted = await deleteClientAction(client.id);
      if (!deleted.success) {
        setResult(deleted);
        return;
      }
      router.push(CLIENTS_PATH);
      showUndo(`Client "${client.name}" dihapus.`, async () => {
        const restored = await restoreClientAction(client.id);
        if (restored.error) toast.error(restored.error);
        else toast.success(restored.success);
      });
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      {result.error ? <FormAlert tone="error">{result.error}</FormAlert> : null}
      {result.success ? (
        <FormAlert tone="success">{result.success}</FormAlert>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <ClientFormSheet
          client={client}
          trigger={<Button variant="outline">Ubah</Button>}
        />
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={toggleStatus}
        >
          {client.isActive ? "Nonaktifkan" : "Aktifkan lagi"}
        </Button>
        <Button
          type="button"
          variant="destructive"
          disabled={pending}
          onClick={remove}
        >
          Hapus
        </Button>
      </div>
    </div>
  );
}
