import { z } from "zod";
import {
  ACTIVITY_ACTIONS,
  ACTIVITY_ENTITY_TYPES,
  type ActivityAction,
  type ActivityChanges,
  type ActivityEntityType,
} from "@/domain/entities/activity";

export const ACTIVITY_PAGE_SIZE = 30;
export const ENTITY_HISTORY_LIMIT = 50;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Filter datang dari URL: nilai kosong atau tidak dikenal diabaikan, bukan error.
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (value) => (value === "" ? undefined : value),
    schema.optional().catch(undefined),
  );

const date = z
  .string()
  .regex(DATE_PATTERN)
  .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)));

export const listActivitySchema = z.object({
  actorId: optional(z.string().trim().min(1).max(100)),
  entityType: optional(z.enum(ACTIVITY_ENTITY_TYPES)),
  action: optional(z.enum(ACTIVITY_ACTIONS)),
  /** Tanggal awal (YYYY-MM-DD, waktu Jakarta), inklusif. */
  from: optional(date),
  /** Tanggal akhir (YYYY-MM-DD, waktu Jakarta), inklusif. */
  to: optional(date),
  page: z.coerce.number().int().min(1).max(10_000).catch(1).default(1),
});

export type ListActivityInput = z.input<typeof listActivitySchema>;
export type ActivityFilterValues = Omit<
  z.output<typeof listActivitySchema>,
  "page"
>;

export const entityHistorySchema = z.object({
  entityType: z.enum(ACTIVITY_ENTITY_TYPES),
  entityId: z.string().trim().min(1).max(100),
});

export type EntityHistoryInput = z.input<typeof entityHistorySchema>;

export type ActivityItemDto = {
  id: string;
  summary: string;
  actorName: string | null;
  entityType: ActivityEntityType;
  entityId: string;
  action: ActivityAction;
  changes: ActivityChanges | null;
  /** ISO 8601 (UTC). */
  createdAt: string;
};

export type ActivityMemberOption = { userId: string; name: string };

export type ActivityPageDto = {
  items: ActivityItemDto[];
  page: number;
  hasNextPage: boolean;
  /** Filter yang benar-benar dipakai; tanpa `activity.view_all`, `actorId` = user sendiri. */
  filter: ActivityFilterValues;
  /** Pilihan filter anggota; kosong bila user hanya boleh melihat aktivitasnya sendiri. */
  members: ActivityMemberOption[];
  canViewAll: boolean;
};
