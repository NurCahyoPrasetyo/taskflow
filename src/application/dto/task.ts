import { z } from "zod";
import {
  CHECKLIST_ITEM_MAX_LENGTH,
  TASK_DESCRIPTION_MAX_LENGTH,
  TASK_LABELS_MAX,
  TASK_TITLE_MAX_LENGTH,
  type TaskIndicators,
} from "@/domain/entities/task";
import { isCalendarDate } from "@/domain/value-objects/calendar-date";
import {
  DEFAULT_PRIORITY,
  PRIORITIES,
  type Priority,
} from "@/domain/value-objects/priority";
import {
  TASK_STATUSES,
  type TaskStatus,
} from "@/domain/value-objects/task-status";
import { optionalText } from "./form-fields";
import type { LabelDto } from "./label";

export const taskTitleSchema = z
  .string()
  .trim()
  .min(1, "Judul tugas wajib diisi.")
  .max(
    TASK_TITLE_MAX_LENGTH,
    `Judul tugas maksimal ${TASK_TITLE_MAX_LENGTH} huruf.`,
  );

const taskIdField = z.uuid("Tugas tidak ditemukan.");

/** Prioritas dari form ("0"–"4") atau angka; kosong = Sedang (P2). */
const priorityField = z
  .union([z.number(), z.string()])
  .optional()
  .transform((value) =>
    value === undefined || value === "" ? DEFAULT_PRIORITY : Number(value),
  )
  .pipe(
    z.union(
      PRIORITIES.map((p) => z.literal(p)),
      "Pilih prioritas P0 sampai P4.",
    ),
  );

/** Tenggat YYYY-MM-DD; kosong = tanpa tenggat. */
const dueDateField = z
  .string()
  .optional()
  .transform((value) => value?.trim() || null)
  .refine(
    (value) => value === null || isCalendarDate(value),
    "Tanggal belum benar.",
  );

/** Id user penanggung jawab; kosong = belum ada. */
const assigneeField = z
  .string()
  .optional()
  .transform((value) => value?.trim() || null)
  .refine(
    (value) => value === null || value.length <= 100,
    "Penanggung jawab tidak ditemukan.",
  );

/** Id label yang dipasang; dobel diambil sekali. */
const labelIdsField = z
  .array(z.uuid("Label tidak ditemukan."))
  .max(TASK_LABELS_MAX, `Maksimal ${TASK_LABELS_MAX} label.`)
  .optional()
  .transform((ids) => [...new Set(ids ?? [])]);

const descriptionField = optionalText(
  TASK_DESCRIPTION_MAX_LENGTH,
  `Deskripsi maksimal ${TASK_DESCRIPTION_MAX_LENGTH} huruf.`,
);

export const createTaskSchema = z.object({
  projectId: z.uuid("Project tidak ditemukan."),
  title: taskTitleSchema,
  description: descriptionField,
  priority: priorityField,
  dueDate: dueDateField,
  labelIds: labelIdsField,
});

export type CreateTaskInput = z.input<typeof createTaskSchema>;

export const updateTaskSchema = z.object({
  taskId: taskIdField,
  title: taskTitleSchema,
  description: descriptionField,
  priority: priorityField,
  dueDate: dueDateField,
  assigneeId: assigneeField,
  labelIds: labelIdsField,
});

export type UpdateTaskInput = z.input<typeof updateTaskSchema>;

export const taskIdSchema = z.object({ taskId: taskIdField });
export type TaskIdInput = z.input<typeof taskIdSchema>;

export const changeTaskStatusSchema = z.object({
  taskId: taskIdField,
  status: z.enum(TASK_STATUSES, "Status tidak dikenal."),
});
export type ChangeTaskStatusInput = z.input<typeof changeTaskStatusSchema>;

export const listProjectTasksSchema = z.object({
  projectId: z.uuid("Project tidak ditemukan."),
});
export type ListProjectTasksInput = z.input<typeof listProjectTasksSchema>;

const checklistTitle = z
  .string()
  .trim()
  .min(1, "Isi poin checklist dulu.")
  .max(
    CHECKLIST_ITEM_MAX_LENGTH,
    `Poin checklist maksimal ${CHECKLIST_ITEM_MAX_LENGTH} huruf.`,
  );
const checklistItemIdField = z.uuid("Poin checklist tidak ditemukan.");

export const addChecklistItemSchema = z.object({
  taskId: taskIdField,
  title: checklistTitle,
});
export type AddChecklistItemInput = z.input<typeof addChecklistItemSchema>;

export const updateChecklistItemSchema = z
  .object({
    taskId: taskIdField,
    itemId: checklistItemIdField,
    title: checklistTitle.optional(),
    isDone: z.boolean().optional(),
  })
  .refine((value) => value.title !== undefined || value.isDone !== undefined);
export type UpdateChecklistItemInput = z.input<
  typeof updateChecklistItemSchema
>;

export const checklistItemIdSchema = z.object({
  taskId: taskIdField,
  itemId: checklistItemIdField,
});
export type ChecklistItemIdInput = z.input<typeof checklistItemIdSchema>;

export const moveChecklistItemSchema = checklistItemIdSchema.extend({
  direction: z.enum(["up", "down"]),
});
export type MoveChecklistItemInput = z.input<typeof moveChecklistItemSchema>;

/** Hasil `CreateTask`. */
export type TaskDto = {
  id: string;
  projectId: string;
  title: string;
  status: TaskStatus;
};

export type ChecklistItemDto = {
  id: string;
  title: string;
  isDone: boolean;
};

export type TaskListItemDto = {
  id: string;
  title: string;
  status: TaskStatus;
  priority: Priority;
  dueDate: string | null;
  assigneeName: string | null;
  labels: LabelDto[];
  checklistTotal: number;
  checklistDone: number;
  indicators: TaskIndicators;
};

export type TaskDetailDto = {
  id: string;
  projectId: string;
  projectName: string;
  projectSlug: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  /** Status yang boleh dipilih dari status sekarang. */
  nextStatuses: TaskStatus[];
  priority: Priority;
  dueDate: string | null;
  assigneeId: string | null;
  assigneeName: string | null;
  labels: LabelDto[];
  checklist: ChecklistItemDto[];
  indicators: TaskIndicators;
  /** ISO 8601 (UTC). */
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
};

export type AssigneeOptionDto = { userId: string; name: string };

/** Panel detail tugas beserta pilihan form dan hak akses user. */
export type TaskPageDto = {
  task: TaskDetailDto;
  labelOptions: LabelDto[];
  assigneeOptions: AssigneeOptionDto[];
  canUpdate: boolean;
  canDelete: boolean;
};
