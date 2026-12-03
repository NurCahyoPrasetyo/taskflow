// Repository palsu di memori untuk test use case. Tidak dipakai kode aplikasi.
import {
  createActivityLog,
  type ActivityLog,
} from "@/domain/entities/activity";
import type { Client } from "@/domain/entities/client";
import {
  normalizeEmail,
  type Invitation,
  type InvitationDetails,
} from "@/domain/entities/invitation";
import type {
  Member,
  MemberDetails,
  Membership,
} from "@/domain/entities/member";
import type {
  Project,
  ProjectListItem,
  ProjectVisibility,
} from "@/domain/entities/project";
import {
  isOwnerRole,
  sameRoleName,
  SYSTEM_ROLES,
  type Role,
  type RoleDraft,
} from "@/domain/entities/role";
import { sameLabelName, type Label } from "@/domain/entities/label";
import type { ChecklistItem, Task } from "@/domain/entities/task";
import type { Workspace } from "@/domain/entities/workspace";
import type { ActivityLogRepository } from "@/domain/repositories/activity-log-repository";
import type { ClientRepository } from "@/domain/repositories/client-repository";
import type { InvitationRepository } from "@/domain/repositories/invitation-repository";
import type { LabelRepository } from "@/domain/repositories/label-repository";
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
import type { Clock } from "../ports/clock";
import type { InvitationTokens } from "../ports/invitation-tokens";
import type { TransactionRunner } from "../ports/transaction-runner";

export const directTx: TransactionRunner = { run: (work) => work() };

export function userContext(id = "user-1"): UserContext {
  return {
    user: { id, name: `User ${id}`, email: `${id}@contoh.id` },
    session: { id: `session-${id}`, expiresAt: new Date("2026-12-30") },
  };
}

/** Token palsu yang bisa ditebak: `token-0000000000000001`, ...; hash = `hash:<token>`. */
export class FakeInvitationTokens implements InvitationTokens {
  private seq = 0;
  generate() {
    const token = `token-${String(++this.seq).padStart(16, "0")}`;
    return { token, tokenHash: this.hash(token) };
  }
  hash(token: string) {
    return `hash:${token}`;
  }
}

/** Jam yang bisa dimajukan test. */
export class FakeClock implements Clock {
  constructor(public current = new Date("2026-12-01T03:00:00Z")) {}
  now() {
    return this.current;
  }
  advanceDays(days: number) {
    this.current = new Date(this.current.getTime() + days * 86_400_000);
  }
}

type StoredInvitation = Invitation & { tokenHash: string };

export type StoredClient = Client & { deletedAt?: Date | null };

function toClient(stored: StoredClient): Client {
  const client: Partial<StoredClient> & { createdBy?: string } = {
    ...stored,
  };
  delete client.deletedAt;
  delete client.createdBy;
  return client as Client;
}

export type StoredProject = Project & { deletedAt?: Date | null };

export type StoredTask = Task & { deletedAt?: Date | null };

function toTask(stored: StoredTask): Task {
  const task: Partial<StoredTask> = { ...stored };
  delete task.deletedAt;
  return task as Task;
}

function toProject(stored: StoredProject): Project {
  const project: Partial<StoredProject> & { createdBy?: string } = {
    ...stored,
  };
  delete project.deletedAt;
  delete project.createdBy;
  return project as Project;
}

function withoutHash(stored: StoredInvitation): Invitation {
  const invitation: Partial<StoredInvitation> = { ...stored };
  delete invitation.tokenHash;
  return invitation as Invitation;
}

export class InMemoryStore {
  private seq = 0;
  workspaces: Workspace[] = [];
  roles: Role[] = [];
  members: Member[] = [];
  /** Client beserta penanda soft delete (`deletedAt`). */
  clients: StoredClient[] = [];
  /** Project beserta penanda soft delete (`deletedAt`). */
  projects: StoredProject[] = [];
  /** Alias project (`project_alias`), sudah dinormalkan. */
  projectAliases: { workspaceId: string; projectId: string; alias: string }[] =
    [];
  /** Pasangan project member (`project_member`). */
  projectMembers: { projectId: string; userId: string }[] = [];
  invitations: StoredInvitation[] = [];
  /** Tugas beserta penanda soft delete (`deletedAt`). */
  tasks: StoredTask[] = [];
  labels: Label[] = [];
  /** Pasangan tugas–label (`task_label`). */
  taskLabels: { taskId: string; labelId: string }[] = [];
  checklistItems: ChecklistItem[] = [];
  activityLogs: ActivityLog[] = [];
  defaultWorkspace = new Map<string, string>();
  /** Nama user untuk `listUsers`; bawaan `User <id>` seperti `userContext()`. */
  userNames = new Map<string, string>();
  /** Email user; bawaan `<id>@contoh.id` seperti `userContext()`. */
  userEmails = new Map<string, string>();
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
    create: async (workspaceId, draft) => {
      const [role] = await this.roleRepository.createMany(workspaceId, [draft]);
      return role!;
    },
    list: async (workspaceId) => {
      const roles = this.roles.filter(
        (r) => r.workspaceId === this.scope(workspaceId),
      );
      const system = roles.filter((r) => r.isSystem);
      const custom = roles
        .filter((r) => !r.isSystem)
        .sort((a, b) => a.name.localeCompare(b.name));
      return [...system, ...custom].map((role) => ({
        ...role,
        permissions: [...role.permissions],
        memberCount: this.members.filter((m) => m.roleId === role.id).length,
      }));
    },
    findById: async (workspaceId, id) => {
      const role = this.roles.find(
        (r) => r.workspaceId === this.scope(workspaceId) && r.id === id,
      );
      return role ? { ...role, permissions: [...role.permissions] } : null;
    },
    isNameTaken: async (workspaceId, name, exceptId) =>
      this.roles.some(
        (r) =>
          r.workspaceId === this.scope(workspaceId) &&
          r.id !== exceptId &&
          sameRoleName(r.name, name),
      ),
    rename: async (workspaceId, id, name) => {
      const role = this.roles.find(
        (r) => r.workspaceId === this.scope(workspaceId) && r.id === id,
      );
      if (role) role.name = name;
    },
    updatePermissions: async (workspaceId, id, permissions) => {
      const role = this.roles.find(
        (r) => r.workspaceId === this.scope(workspaceId) && r.id === id,
      );
      if (role) role.permissions = [...permissions];
    },
    usage: async (workspaceId, id) => {
      this.scope(workspaceId);
      return {
        members: this.members.filter((m) => m.roleId === id).length,
        pendingInvitations: this.invitations.filter(
          (i) => i.roleId === id && i.status === "pending",
        ).length,
      };
    },
    delete: async (workspaceId, id) => {
      this.scope(workspaceId);
      this.invitations = this.invitations.filter((i) => i.roleId !== id);
      this.roles = this.roles.filter(
        (r) => !(r.workspaceId === workspaceId && r.id === id),
      );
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
          name: this.nameOf(m.userId),
        }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    list: async (workspaceId) =>
      this.members
        .filter((m) => m.workspaceId === this.scope(workspaceId))
        .map((m) => this.memberDetails(m))
        .sort(
          (a, b) =>
            Number(a.status !== "active") - Number(b.status !== "active") ||
            a.name.localeCompare(b.name),
        ),
    findById: async (workspaceId, id) => {
      const member = this.members.find(
        (m) => m.workspaceId === this.scope(workspaceId) && m.id === id,
      );
      return member ? this.memberDetails(member) : null;
    },
    findByUserId: async (workspaceId, userId) => {
      const member = this.members.find(
        (m) => m.workspaceId === this.scope(workspaceId) && m.userId === userId,
      );
      return member ? { ...member } : null;
    },
    findByEmail: async (workspaceId, email) => {
      const member = this.members.find(
        (m) =>
          m.workspaceId === this.scope(workspaceId) &&
          normalizeEmail(this.emailOf(m.userId)) === normalizeEmail(email),
      );
      return member ? { ...member } : null;
    },
    countActiveOwners: async (workspaceId) =>
      this.members.filter(
        (m) =>
          m.workspaceId === this.scope(workspaceId) &&
          m.status === "active" &&
          isOwnerRole(this.roles.find((r) => r.id === m.roleId)!),
      ).length,
    update: async (workspaceId, id, changes) => {
      const member = this.members.find(
        (m) => m.workspaceId === this.scope(workspaceId) && m.id === id,
      );
      if (member) Object.assign(member, changes);
    },
  };

  readonly invitationRepository: InvitationRepository = {
    create: async (input) => {
      this.scope(input.workspaceId);
      const invitation: StoredInvitation = {
        ...input,
        id: this.nextId(),
        status: "pending",
        createdAt: this.now(),
      };
      this.invitations.push(invitation);
      return withoutHash(invitation);
    },
    findByTokenHash: async (tokenHash) => {
      const invitation = this.invitations.find(
        (i) => i.tokenHash === tokenHash,
      );
      return invitation ? this.invitationDetails(invitation) : null;
    },
    findById: async (workspaceId, id) => {
      const invitation = this.invitations.find(
        (i) => i.workspaceId === this.scope(workspaceId) && i.id === id,
      );
      return invitation ? this.invitationDetails(invitation) : null;
    },
    listPending: async (workspaceId) =>
      this.invitations
        .filter(
          (i) =>
            i.workspaceId === this.scope(workspaceId) && i.status === "pending",
        )
        .reverse()
        .map((i) => this.invitationDetails(i)),
    findPendingByEmail: async (workspaceId, email) =>
      this.invitations
        .filter(
          (i) =>
            i.workspaceId === this.scope(workspaceId) &&
            i.status === "pending" &&
            i.email === normalizeEmail(email),
        )
        .map(withoutHash),
    closePending: async (workspaceId, id, status) => {
      const invitation = this.invitations.find(
        (i) =>
          i.workspaceId === this.scope(workspaceId) &&
          i.id === id &&
          i.status === "pending",
      );
      if (!invitation) return false;
      invitation.status = status;
      return true;
    },
  };

  private nameOf(userId: string) {
    return this.userNames.get(userId) ?? `User ${userId}`;
  }

  private emailOf(userId: string) {
    return this.userEmails.get(userId) ?? `${userId}@contoh.id`;
  }

  private memberDetails(member: Member): MemberDetails {
    const role = this.roles.find((r) => r.id === member.roleId)!;
    return {
      ...member,
      name: this.nameOf(member.userId),
      email: this.emailOf(member.userId),
      roleName: role.name,
      roleIsSystem: role.isSystem,
      joinedAt: new Date(0),
    };
  }

  private invitationDetails(stored: StoredInvitation): InvitationDetails {
    const invitation = withoutHash(stored);
    const role = this.roles.find((r) => r.id === invitation.roleId)!;
    return {
      ...invitation,
      workspaceName: this.workspaces.find(
        (w) => w.id === invitation.workspaceId,
      )!.name,
      roleName: role.name,
      roleIsSystem: role.isSystem,
      inviterName: this.nameOf(invitation.invitedBy),
    };
  }

  /** Undangan langsung ke store (tanpa use case), misal untuk aturan hapus role. */
  addInvitation(
    ctx: RequestContext,
    input: Pick<Invitation, "roleId"> & Partial<StoredInvitation>,
  ): StoredInvitation {
    const invitation: StoredInvitation = {
      id: this.nextId(),
      workspaceId: ctx.workspaceId,
      email: "tamu@contoh.id",
      status: "pending",
      invitedBy: ctx.user.id,
      expiresAt: new Date("2100-01-01"),
      createdAt: this.now(),
      tokenHash: `hash:manual-${this.invitations.length}`,
      ...input,
    };
    this.invitations.push(invitation);
    return invitation;
  }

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
      const client: StoredClient = {
        picName: null,
        email: null,
        phone: null,
        color: null,
        notes: null,
        ...input,
        id: this.nextId(),
        isActive: true,
        deletedAt: null,
      };
      this.clients.push(client);
      return toClient(client);
    },
    findById: async (workspaceId, id) => {
      const client = this.clients.find(
        (c) =>
          c.workspaceId === this.scope(workspaceId) &&
          c.id === id &&
          !c.deletedAt,
      );
      return client ? toClient(client) : null;
    },
    findDeletedById: async (workspaceId, id) => {
      const client = this.clients.find(
        (c) =>
          c.workspaceId === this.scope(workspaceId) &&
          c.id === id &&
          Boolean(c.deletedAt),
      );
      return client ? toClient(client) : null;
    },
    list: async (workspaceId, { search, status }) => {
      const keyword = search?.trim().toLowerCase();
      return this.clients
        .filter(
          (c) =>
            c.workspaceId === this.scope(workspaceId) &&
            !c.deletedAt &&
            (!status || c.isActive === (status === "active")) &&
            (!keyword ||
              [c.code, c.name, c.picName].some((value) =>
                value?.toLowerCase().includes(keyword),
              )),
        )
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((c) => ({
          ...toClient(c),
          activeProjectCount: this.activeProjectsOf(c.id),
        }));
    },
    isCodeTaken: async (workspaceId, code, exceptId) =>
      this.clients.some(
        (c) =>
          c.workspaceId === this.scope(workspaceId) &&
          c.code === code &&
          c.id !== exceptId,
      ),
    update: async (workspaceId, id, changes) => {
      const client = this.clients.find(
        (c) => c.workspaceId === this.scope(workspaceId) && c.id === id,
      );
      if (client) Object.assign(client, changes);
    },
    countActiveProjects: async (workspaceId, clientId) => {
      this.scope(workspaceId);
      return this.activeProjectsOf(clientId);
    },
    softDelete: async (workspaceId, id) => {
      const client = this.clients.find(
        (c) => c.workspaceId === this.scope(workspaceId) && c.id === id,
      );
      if (client) client.deletedAt = this.now();
    },
    restore: async (workspaceId, id) => {
      const client = this.clients.find(
        (c) => c.workspaceId === this.scope(workspaceId) && c.id === id,
      );
      if (client) client.deletedAt = null;
    },
  };

  private activeProjectsOf(clientId: string) {
    return this.projects.filter(
      (p) => p.clientId === clientId && p.status === "active" && !p.deletedAt,
    ).length;
  }

  readonly projectRepository: ProjectRepository = {
    create: async (input) => {
      this.scope(input.workspaceId);
      const project: StoredProject = {
        description: null,
        color: null,
        repoUrl: null,
        stageUrl: null,
        prodUrl: null,
        ...input,
        id: this.nextId(),
        status: "active",
        deletedAt: null,
      };
      this.projects.push(project);
      return toProject(project);
    },
    findById: async (workspaceId, id, visibility) => {
      const project = this.visibleProjects(workspaceId, visibility).find(
        (p) => p.id === id,
      );
      return project ? toProject(project) : null;
    },
    findBySlug: async (workspaceId, slug, visibility) => {
      const project = this.visibleProjects(workspaceId, visibility).find(
        (p) => p.slug === slug,
      );
      return project ? this.projectListItem(project) : null;
    },
    findDeletedById: async (workspaceId, id, visibility) => {
      const project = this.visibleProjects(workspaceId, visibility, true).find(
        (p) => p.id === id,
      );
      return project ? toProject(project) : null;
    },
    list: async (workspaceId, visibility, filter = {}) => {
      const keyword = filter.search?.trim().toLowerCase();
      return this.visibleProjects(workspaceId, visibility)
        .filter(
          (p) =>
            (!filter.clientId || p.clientId === filter.clientId) &&
            (!filter.status || p.status === filter.status) &&
            (!keyword ||
              [p.name, p.slug, ...this.aliasesOf(p.id)].some((value) =>
                value.toLowerCase().includes(keyword),
              )),
        )
        .map((p) => this.projectListItem(p))
        .sort((a, b) => a.name.localeCompare(b.name));
    },
    isSlugTaken: async (workspaceId, slug, exceptId) =>
      this.projects.some(
        (p) =>
          p.workspaceId === this.scope(workspaceId) &&
          p.slug === slug &&
          p.id !== exceptId,
      ),
    update: async (workspaceId, id, changes) => {
      const project = this.projects.find(
        (p) => p.workspaceId === this.scope(workspaceId) && p.id === id,
      );
      if (project) Object.assign(project, changes);
    },
    softDelete: async (workspaceId, id) => {
      const project = this.projects.find(
        (p) => p.workspaceId === this.scope(workspaceId) && p.id === id,
      );
      if (project) project.deletedAt = this.now();
    },
    restore: async (workspaceId, id) => {
      const project = this.projects.find(
        (p) => p.workspaceId === this.scope(workspaceId) && p.id === id,
      );
      if (project) project.deletedAt = null;
    },
    listAliases: async (workspaceId, projectId) => {
      this.scope(workspaceId);
      return this.aliasesOf(projectId);
    },
    listWorkspaceAliases: async (workspaceId) =>
      this.projectAliases
        .filter((a) => a.workspaceId === this.scope(workspaceId))
        .map(({ projectId, alias }) => ({ projectId, alias }))
        .sort((a, b) => a.alias.localeCompare(b.alias)),
    findTakenAliases: async (workspaceId, aliases, exceptProjectId) =>
      this.projectAliases
        .filter(
          (a) =>
            a.workspaceId === this.scope(workspaceId) &&
            a.projectId !== exceptProjectId &&
            aliases.includes(a.alias),
        )
        .map((a) => a.alias),
    replaceAliases: async (workspaceId, projectId, aliases) => {
      this.scope(workspaceId);
      this.projectAliases = this.projectAliases.filter(
        (a) => a.projectId !== projectId,
      );
      for (const alias of aliases) {
        // Sama seperti index unik (workspace_id, alias) di database.
        if (
          this.projectAliases.some(
            (a) => a.workspaceId === workspaceId && a.alias === alias,
          )
        ) {
          throw new Error(`duplicate alias ${alias}`);
        }
        this.projectAliases.push({ workspaceId, projectId, alias });
      }
    },
    listMembers: async (workspaceId, projectId) => {
      this.scope(workspaceId);
      return this.projectMembers
        .filter((pm) => pm.projectId === projectId)
        .map((pm) => ({
          userId: pm.userId,
          name: this.nameOf(pm.userId),
          email: this.emailOf(pm.userId),
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
    },
    addMember: async (workspaceId, projectId, userId) => {
      this.scope(workspaceId);
      if (
        this.projectMembers.some(
          (pm) => pm.projectId === projectId && pm.userId === userId,
        )
      ) {
        return false;
      }
      this.projectMembers.push({ projectId, userId });
      return true;
    },
    removeMember: async (workspaceId, projectId, userId) => {
      this.scope(workspaceId);
      const before = this.projectMembers.length;
      this.projectMembers = this.projectMembers.filter(
        (pm) => !(pm.projectId === projectId && pm.userId === userId),
      );
      return this.projectMembers.length < before;
    },
  };

  private aliasesOf(projectId: string) {
    return this.projectAliases
      .filter((a) => a.projectId === projectId)
      .map((a) => a.alias)
      .sort();
  }

  private projectListItem(project: StoredProject): ProjectListItem {
    const client = this.clients.find((c) => c.id === project.clientId);
    return {
      ...toProject(project),
      clientName: client?.name ?? "",
      clientCode: client?.code ?? "",
      clientColor: client?.color ?? null,
    };
  }

  /** Project di workspace yang terlihat oleh user; `deleted` = yang sudah dihapus saja. */
  private visibleProjects(
    workspaceId: string,
    visibility: ProjectVisibility,
    deleted = false,
  ) {
    return this.projects.filter(
      (p) =>
        p.workspaceId === this.scope(workspaceId) &&
        Boolean(p.deletedAt) === deleted &&
        (visibility.scope === "all" ||
          this.projectMembers.some(
            (pm) => pm.projectId === p.id && pm.userId === visibility.userId,
          )),
    );
  }

  readonly taskRepository: TaskRepository = {
    create: async (input) => {
      this.scope(input.workspaceId);
      const task: StoredTask = {
        description: null,
        priority: 2,
        dueDate: null,
        assigneeId: null,
        ...input,
        id: this.nextId(),
        status: "todo",
        startedAt: null,
        completedAt: null,
        createdAt: this.now(),
        deletedAt: null,
      };
      this.tasks.push(task);
      return toTask(task);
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
    findById: async (workspaceId, id, visibility) => {
      const task = this.findTask(workspaceId, id, false);
      const project = task && this.visibleProject(task, visibility);
      if (!task || !project) return null;
      return {
        ...toTask(task),
        projectName: project.name,
        projectSlug: project.slug,
        assigneeName: task.assigneeId ? this.nameOf(task.assigneeId) : null,
      };
    },
    findDeletedById: async (workspaceId, id, visibility) => {
      const task = this.findTask(workspaceId, id, true);
      return task && this.visibleProject(task, visibility)
        ? toTask(task)
        : null;
    },
    listByProject: async (workspaceId, projectId) =>
      this.tasks
        .filter(
          (t) =>
            t.workspaceId === this.scope(workspaceId) &&
            t.projectId === projectId &&
            !t.deletedAt,
        )
        .sort((a, b) => a.position - b.position)
        .map((t) => {
          const checklist = this.checklistOf(t.id);
          return {
            ...toTask(t),
            assigneeName: t.assigneeId ? this.nameOf(t.assigneeId) : null,
            labels: this.labelsOf(t.id),
            checklistTotal: checklist.length,
            checklistDone: checklist.filter((i) => i.isDone).length,
          };
        }),
    update: async (workspaceId, id, changes) => {
      const task = this.tasks.find(
        (t) => t.workspaceId === this.scope(workspaceId) && t.id === id,
      );
      if (task) Object.assign(task, changes);
    },
    softDelete: async (workspaceId, id) => {
      const task = this.findTask(workspaceId, id, false);
      if (task) task.deletedAt = this.now();
    },
    restore: async (workspaceId, id) => {
      const task = this.findTask(workspaceId, id, true);
      if (task) task.deletedAt = null;
    },
    listLabels: async (workspaceId, taskId) => {
      this.scope(workspaceId);
      return this.labelsOf(taskId);
    },
    replaceLabels: async (workspaceId, taskId, labelIds) => {
      this.scope(workspaceId);
      this.taskLabels = [
        ...this.taskLabels.filter((tl) => tl.taskId !== taskId),
        ...labelIds.map((labelId) => ({ taskId, labelId })),
      ];
    },
    listChecklist: async (workspaceId, taskId) => {
      this.scope(workspaceId);
      return this.checklistOf(taskId).map((item) => ({ ...item }));
    },
    addChecklistItem: async (workspaceId, input) => {
      this.scope(workspaceId);
      const item = { ...input, id: this.nextId(), isDone: false };
      this.checklistItems.push(item);
      return { ...item };
    },
    updateChecklistItem: async (workspaceId, taskId, id, changes) => {
      this.scope(workspaceId);
      const item = this.checklistItems.find(
        (i) => i.taskId === taskId && i.id === id,
      );
      if (item) Object.assign(item, changes);
    },
    deleteChecklistItem: async (workspaceId, taskId, id) => {
      this.scope(workspaceId);
      this.checklistItems = this.checklistItems.filter(
        (i) => !(i.taskId === taskId && i.id === id),
      );
    },
  };

  private findTask(workspaceId: string, id: string, deleted: boolean) {
    return this.tasks.find(
      (t) =>
        t.workspaceId === this.scope(workspaceId) &&
        t.id === id &&
        Boolean(t.deletedAt) === deleted,
    );
  }

  /** Project tugas bila belum dihapus dan terlihat oleh user. */
  private visibleProject(task: StoredTask, visibility: ProjectVisibility) {
    return this.visibleProjects(task.workspaceId, visibility).find(
      (p) => p.id === task.projectId,
    );
  }

  private labelsOf(taskId: string): Label[] {
    const ids = new Set(
      this.taskLabels
        .filter((tl) => tl.taskId === taskId)
        .map((tl) => tl.labelId),
    );
    return this.labels
      .filter((l) => ids.has(l.id))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((l) => ({ ...l }));
  }

  private checklistOf(taskId: string): ChecklistItem[] {
    return this.checklistItems
      .filter((i) => i.taskId === taskId)
      .sort((a, b) => a.position - b.position);
  }

  readonly labelRepository: LabelRepository = {
    list: async (workspaceId) =>
      this.labels
        .filter((l) => l.workspaceId === this.scope(workspaceId))
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((l) => ({
          ...l,
          taskCount: this.taskLabels.filter(
            (tl) =>
              tl.labelId === l.id &&
              this.tasks.some((t) => t.id === tl.taskId && !t.deletedAt),
          ).length,
        })),
    findById: async (workspaceId, id) => {
      const label = this.labels.find(
        (l) => l.workspaceId === this.scope(workspaceId) && l.id === id,
      );
      return label ? { ...label } : null;
    },
    findByIds: async (workspaceId, ids) =>
      this.labels
        .filter(
          (l) =>
            l.workspaceId === this.scope(workspaceId) && ids.includes(l.id),
        )
        .map((l) => ({ ...l })),
    isNameTaken: async (workspaceId, name, exceptId) =>
      this.labels.some(
        (l) =>
          l.workspaceId === this.scope(workspaceId) &&
          l.id !== exceptId &&
          sameLabelName(l.name, name),
      ),
    create: async (input) => {
      this.scope(input.workspaceId);
      const label = { ...input, id: this.nextId() };
      this.labels.push(label);
      return { ...label };
    },
    update: async (workspaceId, id, changes) => {
      const label = this.labels.find(
        (l) => l.workspaceId === this.scope(workspaceId) && l.id === id,
      );
      if (label) Object.assign(label, changes);
    },
    delete: async (workspaceId, id) => {
      this.scope(workspaceId);
      this.labels = this.labels.filter((l) => l.id !== id);
      this.taskLabels = this.taskLabels.filter((tl) => tl.labelId !== id);
    },
  };

  /** Label langsung ke store (tanpa use case dan log). */
  addLabel(workspaceId: string, name: string, color: string | null = null) {
    const label: Label = { id: this.nextId(), workspaceId, name, color };
    this.labels.push(label);
    return label;
  }

  /** Tugas langsung ke store (tanpa use case dan log); penanggung jawab = pembuatnya. */
  addTask(
    workspaceId: string,
    input: Pick<Task, "projectId" | "title" | "createdBy"> &
      Partial<StoredTask>,
  ): StoredTask {
    const task: StoredTask = {
      id: this.nextId(),
      workspaceId,
      description: null,
      status: "todo",
      priority: 2,
      dueDate: null,
      position: this.tasks.length + 1,
      assigneeId: input.createdBy,
      startedAt: null,
      completedAt: null,
      createdAt: this.now(),
      deletedAt: null,
      ...input,
    };
    this.tasks.push(task);
    return task;
  }

  /** Client langsung ke store (tanpa use case dan log). */
  addClient(
    workspaceId: string,
    input: Pick<Client, "code" | "name"> & Partial<StoredClient>,
  ): StoredClient {
    const client: StoredClient = {
      id: this.nextId(),
      workspaceId,
      picName: null,
      email: null,
      phone: null,
      color: null,
      notes: null,
      isActive: true,
      deletedAt: null,
      ...input,
    };
    this.clients.push(client);
    return client;
  }

  /** Project langsung ke store (tanpa use case dan log); slug dibuat dari nama. */
  addProject(
    workspaceId: string,
    input: Pick<Project, "clientId" | "name"> & Partial<StoredProject>,
  ): StoredProject {
    const project: StoredProject = {
      id: this.nextId(),
      workspaceId,
      slug: input.name.toLowerCase().replaceAll(" ", "-"),
      description: null,
      color: null,
      repoUrl: null,
      stageUrl: null,
      prodUrl: null,
      status: "active",
      deletedAt: null,
      ...input,
    };
    this.projects.push(project);
    return project;
  }

  /** Workspace berisi tiga role bawaan dan `userId` sebagai anggota dengan salah satunya. */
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
    for (const draft of SYSTEM_ROLES) {
      this.roles.push({
        ...draft,
        permissions: [...draft.permissions],
        id: this.nextId(),
        workspaceId: workspace.id,
      });
    }
    return this.addMember(workspace.id, userId, roleName);
  }

  /** Tambah `userId` ke workspace yang sudah ada dengan role bernama `roleName`. */
  addMember(
    workspaceId: string,
    userId: string,
    roleName: string,
  ): RequestContext {
    const role = this.roles.find(
      (r) => r.workspaceId === workspaceId && r.name === roleName,
    )!;
    const member: Member = {
      id: this.nextId(),
      workspaceId,
      userId,
      roleId: role.id,
      status: "active",
    };
    this.members.push(member);
    return this.contextOf(member);
  }

  /** Konteks baru untuk anggota, dibaca ulang dari role (setelah permission diubah). */
  contextOf(member: Member): RequestContext {
    return createRequestContext(
      userContext(member.userId),
      this.membershipOf(member),
    );
  }
}
