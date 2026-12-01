import type { RequestContext } from "../../context/request-context";
import {
  setUpFirstProjectSchema,
  type SetUpFirstProjectInput,
} from "../../dto/onboarding";
import type { ProjectDto } from "../../dto/project";
import type { TaskDto } from "../../dto/task";
import type { TransactionRunner } from "../../ports/transaction-runner";
import type { CreateProject } from "../project/create-project";
import type { CreateTask } from "../task/create-task";

/**
 * Langkah ketiga onboarding: project pertama dan (opsional) tugas pertamanya dalam satu
 * transaksi, jadi gagal membuat tugas tidak meninggalkan project setengah jadi.
 * Permission dicek oleh `CreateProject` dan `CreateTask`.
 */
export class SetUpFirstProject {
  constructor(
    private readonly createProject: CreateProject,
    private readonly createTask: CreateTask,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: RequestContext,
    input: SetUpFirstProjectInput,
  ): Promise<{ project: ProjectDto; task: TaskDto | null }> {
    const data = setUpFirstProjectSchema.parse(input);

    return this.tx.run(async () => {
      const project = await this.createProject.execute(ctx, {
        clientId: data.clientId,
        name: data.projectName,
      });
      const task = data.taskTitle
        ? await this.createTask.execute(ctx, {
            projectId: project.id,
            title: data.taskTitle,
          })
        : null;
      return { project, task };
    });
  }
}
