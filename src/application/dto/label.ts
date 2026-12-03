import { z } from "zod";
import { LABEL_NAME_MAX_LENGTH } from "@/domain/entities/label";
import { optionalColor } from "./form-fields";

const labelNameSchema = z
  .string()
  .trim()
  .min(1, "Nama label wajib diisi.")
  .max(
    LABEL_NAME_MAX_LENGTH,
    `Nama label maksimal ${LABEL_NAME_MAX_LENGTH} huruf.`,
  );

export const createLabelSchema = z.object({
  name: labelNameSchema,
  color: optionalColor,
});
export type CreateLabelInput = z.input<typeof createLabelSchema>;

export const updateLabelSchema = createLabelSchema.extend({
  labelId: z.uuid("Label tidak ditemukan."),
});
export type UpdateLabelInput = z.input<typeof updateLabelSchema>;

export const labelIdSchema = z.object({
  labelId: z.uuid("Label tidak ditemukan."),
});
export type LabelIdInput = z.input<typeof labelIdSchema>;

export type LabelDto = { id: string; name: string; color: string | null };

export type LabelListItemDto = LabelDto & { taskCount: number };

export type LabelPageDto = {
  labels: LabelListItemDto[];
  canManage: boolean;
};
