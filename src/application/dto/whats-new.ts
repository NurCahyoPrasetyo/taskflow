import { z } from "zod";
import { isAppVersion } from "@/domain/value-objects/app-version";

export const whatsNewVersionSchema = z.object({
  latestVersion: z
    .string()
    .refine(isAppVersion, "Versi harus berformat MAJOR.MINOR.PATCH."),
});

export type WhatsNewVersionInput = z.input<typeof whatsNewVersionSchema>;

export type WhatsNewStatus = {
  /** Ada versi What's New yang belum dibuka user (badge titik di menu). */
  hasUnseen: boolean;
};
