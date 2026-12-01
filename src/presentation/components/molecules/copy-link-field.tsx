"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "../atoms/button";
import { Icon } from "../atoms/icon";
import { Input } from "../atoms/input";
import { Label } from "../atoms/label";

type CopyLinkFieldProps = {
  id: string;
  label: string;
  value: string;
};

/** Link yang hanya bisa dibaca + tombol salin. Bila clipboard ditolak, isi link dipilih. */
export function CopyLinkField({ id, label, value }: CopyLinkFieldProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      (document.getElementById(id) as HTMLInputElement | null)?.select();
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <Input
          id={id}
          readOnly
          value={value}
          onFocus={(event) => event.currentTarget.select()}
        />
        <Button type="button" variant="outline" onClick={copy}>
          <Icon icon={copied ? Check : Copy} />
          {copied ? "Disalin" : "Salin link"}
        </Button>
      </div>
    </div>
  );
}
