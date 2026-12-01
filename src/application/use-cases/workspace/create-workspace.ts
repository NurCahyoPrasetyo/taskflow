import { diffChanges } from "@/domain/entities/activity";
import { OWNER_ROLE_NAME, SYSTEM_ROLES } from "@/domain/entities/role";
import type { Workspace } from "@/domain/entities/workspace";
import { ConflictError } from "@/domain/errors/domain-error";
import type { MemberRepository } from "@/domain/repositories/member-repository";
import type { RoleRepository } from "@/domain/repositories/role-repository";
import type { UserPreferenceRepository } from "@/domain/repositories/user-preference-repository";
import type { WorkspaceRepository } from "@/domain/repositories/workspace-repository";
import { slugCandidate, slugify } from "@/domain/value-objects/slug";
import type { UserContext } from "../../context/request-context";
import {
  createWorkspaceSchema,
  type CreateWorkspaceInput,
  type WorkspaceDto,
} from "../../dto/workspace";
import type { ActivityLogger } from "../../ports/activity-logger";
import type { TransactionRunner } from "../../ports/transaction-runner";
import { findAvailable } from "../shared/find-available";

const MAX_SLUG_RETRIES = 5;

/**
 * Langkah pertama onboarding: membuat workspace, role bawaan (Owner/Admin/Member), dan
 * menjadikan pembuatnya Owner. Belum ada workspace sehingga belum ada permission; setiap
 * user yang login boleh membuat workspace pertamanya.
 */
export class CreateWorkspace {
  constructor(
    private readonly workspaces: WorkspaceRepository,
    private readonly roles: RoleRepository,
    private readonly members: MemberRepository,
    private readonly preferences: UserPreferenceRepository,
    private readonly activity: ActivityLogger,
    private readonly tx: TransactionRunner,
  ) {}

  async execute(
    ctx: UserContext,
    input: CreateWorkspaceInput,
  ): Promise<WorkspaceDto> {
    const { name } = createWorkspaceSchema.parse(input);
    const userId = ctx.user.id;

    return this.tx.run(async () => {
      // MVP: satu workspace per user; mencegah dobel klik membuat dua workspace.
      if (await this.members.findActiveMembership(userId, null)) {
        throw new ConflictError("workspace", "member");
      }

      const workspace = await this.insertWithFreeSlug(name, userId);
      const roles = await this.roles.createMany(workspace.id, SYSTEM_ROLES);
      const owner = roles.find((role) => role.name === OWNER_ROLE_NAME)!;
      await this.members.create({
        workspaceId: workspace.id,
        userId,
        roleId: owner.id,
      });
      await this.preferences.saveDefaultWorkspaceId(userId, workspace.id);
      await this.activity.log(
        { workspaceId: workspace.id, user: ctx.user },
        {
          entityType: "workspace",
          entityId: workspace.id,
          action: "created",
          entityLabel: workspace.name,
          changes: diffChanges(
            {},
            { name: workspace.name, slug: workspace.slug },
          ),
        },
      );

      return { id: workspace.id, name: workspace.name, slug: workspace.slug };
    });
  }

  // Slug dicek dulu, lalu dicoba lagi bila keduluan pendaftar lain dengan nama yang sama.
  private async insertWithFreeSlug(
    name: string,
    ownerId: string,
  ): Promise<Workspace> {
    const base = slugify(name, "workspace");
    for (let retry = 0; ; retry++) {
      const slug = await findAvailable(
        (attempt) => slugCandidate(base, attempt),
        (value) => this.workspaces.isSlugTaken(value),
      );
      const workspace = await this.workspaces.create({ name, slug, ownerId });
      if (workspace) return workspace;
      if (retry >= MAX_SLUG_RETRIES)
        throw new ConflictError("workspace", "slug");
    }
  }
}
