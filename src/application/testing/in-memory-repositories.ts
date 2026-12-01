// Repository palsu di memori untuk test use case. Tidak dipakai kode aplikasi.
import {
  createActivityLog,
  type ActivityLog,
} from "@/domain/entities/activity";
import type { Client } from "@/domain/entities/client";
import type { Member, Membership } from "@/domain/entities/member";
import type { Project } from "@/domain/entities/project";
import {
  SYSTEM_ROLES,
  type Role,
  type RoleDraft,
} from "@/domain/entities/role";
import type { Task } from "@/domain/entities/task";
import type { Workspace } from "@/domain/entities/workspace";
import type { ActivityLogRepository } from "@/domain/repositories/activity-log-repository";
import type { ClientRepository } from "@/domain/repositories/client-repository";
import type { MemberRepository } from "@/domain/repositories/member-repository";
import type { ProjectRepository } from "@/domain/repositories/project-repository";
import type { RoleRepository } from "@/domain/repositories/role-repository";
import type { TaskRepository } from "@/domain/repositories/task-repository";
import type { UserPreferenceRepository } from "@/domain/repositories/user-preference-repository";
import type { WorkspaceRepository } from "@/domain/repositories/workspace-repository";
import {
  createRequestContext,
  type RequestContext,
  type UserContext,
} from "../context/request-context";
import type { ActivityLogger } from "../ports/activity-logger";
import type { TransactionRunner } from "../ports/transaction-runner";

export const directTx: TransactionRunner = { run: (work) => work() };

export function userContext(id = "user-1"): UserContext {
  return {
    user: { id, name: `User ${id}`, email: `${id}@contoh.id` },
    session: { id: `session-${id}`, expiresAt: new Date("2026-12-30") },
  };
}

export class InMemoryStore {
  private seq = 0;
  workspaces: Workspace[] = [];
  roles: Role[] = [];
  members: Member[] = [];
  clients: Client[] = [];
  projects: Project[] = [];
  tasks: Task[] = [];
  activityLogs: ActivityLog[] = [];
  defaultWorkspace = new Map<string, string>();
  /** Nama user untuk `listUsers`; bawaan `User <id>` seperti `userContext()`. */
  userNames = new Map<string, string>();
  /** Waktu pencatatan log; bisa diganti test untuk menguji filter tanggal. */
  now = () => new Date();
  /** Setiap `workspaceId` yang dipakai repository untuk membaca/menulis data workspace. */
  workspaceIdsUsed: string[] = [];

  /** UUID berurutan, karena validasi input memakai z.uuid. */
  nextId() {
    return `00000000-0000-4000-8000-${String(++this.seq).padStart(12, "0")}`;
  }

  private scope(workspaceId: string) {
    this.workspaceIdsUsed.push(workspaceId);
    return workspaceId;
  }

  readonly workspaceRepository: WorkspaceRepository = {
    create: async (input) => {
      // Sama seperti index unik slug di database.
      if (this.workspaces.some((w) => w.slug === input.slug)) return null;
      const workspace = { ...input, id: this.nextId() };
      this.workspaces.push(workspace);
      return workspace;
    },
    findById: async (id) => this.workspaces.find((w) => w.id === id) ?? null,
    isSlugTaken: async (slug) => this.workspaces.some((w) => w.slug === slug),
    rename: async (id, name) => {
      this.scope(id);
      const workspace = this.workspaces.find((w) => w.id === id);
      if (workspace) workspace.name = name;
    },
  };

  readonly roleRepository: RoleRepository = {
    createMany: async (workspaceId, drafts: readonly RoleDraft[]) => {
      this.scope(workspaceId);
      const created = drafts.map((draft) => ({
        ...draft,
        permissions: [...draft.permissions],
        id: this.nextId(),
        workspaceId,
      }));
      this.roles.push(...created);
      return created;
    },
  };

  readonly memberRepository: MemberRepository = {
    create: async (input) => {
      this.scope(input.workspaceId);
      const member: Member = {
        ...input,
        id: this.nextId(),
        status: "active",
      };
      this.members.push(member);
      return member;
    },
    findActiveMembership: async (userId, preferredWorkspaceId) => {
      const active = this.members.filter(
        (m) => m.userId === userId && m.status === "active",
      );
      const member =
        active.find((m) => m.workspaceId === preferredWorkspaceId) ?? active[0];
      return member ? this.membershipOf(member) : null;
    },
    listUsers: async (workspaceId) =>
      this.members
        .filter((m) => m.workspaceId === this.scope(workspaceId))
        .map((m) => ({
          userId: m.userId,
          name: this.userNames.get(m.userId) ?? `User ${m.userId}`,
        }))
        .sort((a, b) => a.name.localeCompare(b.name)),
  };

  readonly activityLogger: ActivityLogger = {
    log: async (actor, entry) => {
      this.scope(actor.workspaceId);
      this.activityLogs.push({
        ...createActivityLog(actor, entry),
        id: this.nextId(),
        actorName: actor.user.name,
        createdAt: this.now(),
      });
    },
  };

  readonly activityLogRepository: ActivityLogRepository = {
    list: async (workspaceId, filter, { limit, offset }) =>
      this.activityLogs
        .filter(
          (log) =>
            log.workspaceId === this.scope(workspaceId) &&
            (!filter.actorId || log.actorId === filter.actorId) &&
            (!filter.entityType || log.entityType === filter.entityType) &&
            (!filter.entityId || log.entityId === filter.entityId) &&
            (!filter.action || log.action === filter.action) &&
            (!filter.from || log.createdAt >= filter.from) &&
            (!filter.to || log.createdAt < filter.to),
        )
        // Terbaru di atas; waktu sama → yang dicatat belakangan di atas.
        .reverse()
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(offset, offset + limit),
  };

  private membershipOf(member: Member): Membership {
    const workspace = this.workspaces.find((w) => w.id === member.workspaceId)!;
    const role = this.roles.find((r) => r.id === member.roleId)!;
    return {
      memberId: member.id,
      workspaceId: workspace.id,
      workspaceName: workspace.name,
      roleId: role.id,
      roleName: role.name,
      roleIsSystem: role.isSystem,
      rolePermissions: role.permissions,
    };
  }

  readonly preferenceRepository: UserPreferenceRepository = {
    findLastSeenVersion: async () => null,
    saveLastSeenVersion: async () => {},
    findDefaultWorkspaceId: async (userId) =>
      this.defaultWorkspace.get(userId) ?? null,
    saveDefaultWorkspaceId: async (userId, workspaceId) => {
      this.defaultWorkspace.set(userId, workspaceId);
    },
  };

  readonly clientRepository: ClientRepository = {
    create: async (input) => {
      this.scope(input.workspaceId);
      const client = { ...input, id: this.nextId() };
      this.clients.push(client);
      return client;
    },
    findById: async (workspaceId, id) =>
      this.clients.find(
        (c) => c.workspaceId === this.scope(workspaceId) && c.id === id,
      ) ?? null,
    isCodeTaken: async (workspaceId, code) =>
      this.clients.some(
        (c) => c.workspaceId === this.scope(workspaceId) && c.code === code,
      ),
  };

  readonly projectRepository: ProjectRepository = {
    create: async (input) => {
      this.scope(input.workspaceId);
      const project = { ...input, id: this.nextId() };
      this.projects.push(project);
      return project;
    },
    findById: async (workspaceId, id) =>
      this.projects.find(
        (p) => p.workspaceId === this.scope(workspaceId) && p.id === id,
      ) ?? null,
    isSlugTaken: async (workspaceId, slug) =>
      this.projects.some(
        (p) => p.workspaceId === this.scope(workspaceId) && p.slug === slug,
      ),
  };

  readonly taskRepository: TaskRepository = {
    create: async (input) => {
      this.scope(input.workspaceId);
      const task: Task = { ...input, id: this.nextId(), status: "todo" };
      this.tasks.push(task);
      return task;
    },
    nextPosition: async (workspaceId, projectId) => {
      this.scope(workspaceId);
      const positions = this.tasks
        .filter(
          (t) => t.workspaceId === workspaceId && t.projectId === projectId,
        )
        .map((t) => t.position);
      return Math.max(0, ...positions) + 1;
    },
  };

  /** Workspace berisi `userId` dengan salah satu role bawaan. */
  addWorkspace(
    userId: string,
    roleName: "Owner" | "Admin" | "Member",
  ): RequestContext {
    const workspace: Workspace = {
      id: this.nextId(),
      name: `Workspace ${userId}`,
      slug: this.nextId(),
      ownerId: userId,
    };
    this.workspaces.push(workspace);
    const draft = SYSTEM_ROLES.find((r) => r.name === roleName)!;
    const role: Role = {
      ...draft,
      permissions: [...draft.permissions],
      id: this.nextId(),
      workspaceId: workspace.id,
    };
    this.roles.push(role);
    const member: Member = {
      id: this.nextId(),
      workspaceId: workspace.id,
      userId,
      roleId: role.id,
      status: "active",
    };
    this.members.push(member);
    return createRequestContext(userContext(userId), this.membershipOf(member));
  }
}
