import { NotFoundError } from "@/domain/errors/domain-error";
import type { LabelRepository } from "@/domain/repositories/label-repository";
import type { MemberRepository } from "@/domain/repositories/member-repository";
import type { TaskRepository } from "@/domain/repositories/task-repository";
import { jakartaDate } from "@/domain/value-objects/calendar-date";
import type { RequestContext } from "../../context/request-context";
import {
  taskIdSchema,
  type TaskIdInput,
  type TaskPageDto,
} from "../../dto/task";
import type { Clock } from "../../ports/clock";
import {
  deleteTaskPermission,
  findVisibleTask,
  toLabelDto,
  toTaskDetail,
} from "./task-helpers";

/**
 * Panel detail tugas: isian, label, checklist, penanda terlambat/tertunda, dan pilihan form.
 * Tugas di project yang tidak terlihat oleh user dianggap tidak ada.
 */
export class GetTask {
  constructor(
    private readonly tasks: TaskRepository,
    private readonly labels: LabelRepository,
    private readonly members: MemberRepository,
    private readonly clock: Clock,
  ) {}

  async execute(ctx: RequestContext, input: TaskIdInput): Promise<TaskPageDto> {
    // Id dari URL yang rusak diperlakukan sama dengan tugas yang tidak ada.
    const parsed = taskIdSchema.safeParse(input);
    if (!parsed.success) throw new NotFoundError("task", String(input.taskId));
    const { workspaceId } = ctx;

    // Berurutan, bukan Promise.all (lihat catatan pooler Supabase di ListMembers).
    const task = await findVisibleTask(this.tasks, ctx, parsed.data.taskId);
    const labels = await this.tasks.listLabels(workspaceId, task.id);
    const checklist = await this.tasks.listChecklist(workspaceId, task.id);
    const labelOptions = (await this.labels.list(workspaceId)).map(toLabelDto);
    const assigneeOptions = (await this.members.list(workspaceId))
      .filter((m) => m.status === "active" || m.userId === task.assigneeId)
      .map(({ userId, name }) => ({ userId, name }));

    return {
      task: toTaskDetail(
        task,
        labels,
        checklist,
        jakartaDate(this.clock.now()),
      ),
      labelOptions,
      assigneeOptions,
      canUpdate: ctx.can("task.update"),
      canDelete: ctx.can(deleteTaskPermission(ctx, task)),
    };
  }
}
