"use client";

import { useEffect } from "react";
import { markWhatsNewSeenAction } from "../../actions/whats-new";

/**
 * Menandai What's New sudah dibaca setelah halamannya benar-benar tampil di browser
 * (bukan saat render server, agar prefetch tautan tidak ikut menandai).
 */
export function MarkWhatsNewSeen() {
  useEffect(() => {
    void markWhatsNewSeenAction();
  }, []);
  return null;
}
