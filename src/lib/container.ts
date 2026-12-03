// Wiring lapisan: satu-satunya tempat presentation mendapat implementasi infrastructure.
import { headers } from "next/headers";
import type { AuthService } from "@/application/ports/auth-service";
import { GetEntityHistory } from "@/application/use-cases/activity/get-entity-history";
import { ListActivity } from "@/application/use-cases/activity/list-activity";
import { CreateClient } from "@/application/use-cases/client/create-client";
import { DeleteClient } from "@/application/use-cases/client/delete-client";
import { GetClient } from "@/application/use-cases/client/get-client";
import { ListClients } from "@/application/use-cases/client/list-clients";
import { RestoreClient } from "@/application/use-cases/client/restore-client";
import { SetClientStatus } from "@/application/use-cases/client/set-client-status";
import { UpdateClient } from "@/application/use-cases/client/update-client";
import { AcceptInvitation } from "@/application/use-cases/member/accept-invitation";
import { ChangeMemberRole } from "@/application/use-cases/member/change-member-role";
import { GetInvitation } from "@/application/use-cases/member/get-invitation";
import { InviteMember } from "@/application/use-cases/member/invite-member";
import { ListMembers } from "@/application/use-cases/member/list-members";
import { RevokeInvitation } from "@/application/use-cases/member/revoke-invitation";
import { SetMemberStatus } from "@/application/use-cases/member/set-member-status";
import { SetUpFirstProject } from "@/application/use-cases/onboarding/set-up-first-project";
import { AddProjectMember } from "@/application/use-cases/project/add-project-member";
import { CreateProject } from "@/application/use-cases/project/create-project";
import { DeleteProject } from "@/application/use-cases/project/delete-project";
import { GetProject } from "@/application/use-cases/project/get-project";
import { ListProjects } from "@/application/use-cases/project/list-projects";
import { RemoveProjectMember } from "@/application/use-cases/project/remove-project-member";
import { RestoreProject } from "@/application/use-cases/project/restore-project";
import { SetProjectStatus } from "@/application/use-cases/project/set-project-status";
import { UpdateProject } from "@/application/use-cases/project/update-project";
import { CreateRole } from "@/application/use-cases/role/create-role";
import { DeleteRole } from "@/application/use-cases/role/delete-role";
import { ListRoles } from "@/application/use-cases/role/list-roles";
import { RenameRole } from "@/application/use-cases/role/rename-role";
import { UpdateRolePermissions } from "@/application/use-cases/role/update-role-permissions";
import { systemClock } from "@/application/ports/clock";
import { CreateLabel } from "@/application/use-cases/label/create-label";
import { DeleteLabel } from "@/application/use-cases/label/delete-label";
import { ListLabels } from "@/application/use-cases/label/list-labels";
import { UpdateLabel } from "@/application/use-cases/label/update-label";
import { AddChecklistItem } from "@/application/use-cases/task/add-checklist-item";
import { ChangeTaskStatus } from "@/application/use-cases/task/change-task-status";
import { CreateTask } from "@/application/use-cases/task/create-task";
import { DeleteChecklistItem } from "@/application/use-cases/task/delete-checklist-item";
import { DeleteTask } from "@/application/use-cases/task/delete-task";
import { GetQuickAddOptions } from "@/application/use-cases/task/get-quick-add-options";
import { GetTask } from "@/application/use-cases/task/get-task";
import { ListProjectTasks } from "@/application/use-cases/task/list-project-tasks";
import { MoveChecklistItem } from "@/application/use-cases/task/move-checklist-item";
import { QuickAddTask } from "@/application/use-cases/task/quick-add-task";
import { RestoreTask } from "@/application/use-cases/task/restore-task";
import { UndoTaskStatusChange } from "@/application/use-cases/task/undo-task-status-change";
import { UpdateChecklistItem } from "@/application/use-cases/task/update-checklist-item";
import { UpdateTask } from "@/application/use-cases/task/update-task";
import { GetWhatsNewStatus } from "@/application/use-cases/whats-new/get-whats-new-status";
import { MarkWhatsNewSeen } from "@/application/use-cases/whats-new/mark-whats-new-seen";
import { CreateWorkspace } from "@/application/use-cases/workspace/create-workspace";
import { RenameWorkspace } from "@/application/use-cases/workspace/rename-workspace";
import { ResolveRequestContext } from "@/application/use-cases/workspace/resolve-request-context";
import { DrizzleActivityLogRepository } from "@/infrastructure/activity/drizzle-activity-log-repository";
import {
  DrizzleActivityLogger,
  metadataFromHeaders,
} from "@/infrastructure/activity/drizzle-activity-logger";
import { getAuth } from "@/infrastructure/auth/better-auth";
import { BetterAuthService } from "@/infrastructure/auth/better-auth-service";
import { CryptoInvitationTokens } from "@/infrastructure/auth/invitation-tokens";
import { getDb } from "@/infrastructure/db/client";
import { DrizzleTransactionRunner } from "@/infrastructure/db/drizzle-transaction-runner";
import { DrizzleClientRepository } from "@/infrastructure/repositories/drizzle-client-repository";
import { DrizzleInvitationRepository } from "@/infrastructure/repositories/drizzle-invitation-repository";
import { DrizzleLabelRepository } from "@/infrastructure/repositories/drizzle-label-repository";
import { DrizzleMemberRepository } from "@/infrastructure/repositories/drizzle-member-repository";
import { DrizzleProjectRepository } from "@/infrastructure/repositories/drizzle-project-repository";
import { DrizzleRoleRepository } from "@/infrastructure/repositories/drizzle-role-repository";
import { DrizzleTaskRepository } from "@/infrastructure/repositories/drizzle-task-repository";
import { DrizzleUserPreferenceRepository } from "@/infrastructure/repositories/drizzle-user-preference-repository";
import { DrizzleWorkspaceRepository } from "@/infrastructure/repositories/drizzle-workspace-repository";

/** Layanan akun untuk request yang sedang berjalan (membaca cookie sesi dari header). */
export async function getAuthService(): Promise<AuthService> {
  return new BetterAuthService(getAuth(), await headers());
}

/** Handler Better Auth untuk route `/api/auth/*`. */
export function handleAuthRequest(request: Request): Promise<Response> {
  return getAuth().handler(request);
}

const transactions = () => new DrizzleTransactionRunner(getDb());
const userPreferences = () => new DrizzleUserPreferenceRepository(getDb());
const workspaces = () => new DrizzleWorkspaceRepository(getDb());
const members = () => new DrizzleMemberRepository(getDb());
const clients = () => new DrizzleClientRepository(getDb());
const projects = () => new DrizzleProjectRepository(getDb());
const roles = () => new DrizzleRoleRepository(getDb());
const invitations = () => new DrizzleInvitationRepository(getDb());
const tasks = () => new DrizzleTaskRepository(getDb());
const labels = () => new DrizzleLabelRepository(getDb());
const invitationTokens = new CryptoInvitationTokens();
// IP dan user agent request yang sedang berjalan ikut disimpan di metadata log.
const activityLogger = () =>
  new DrizzleActivityLogger(getDb(), async () =>
    metadataFromHeaders(await headers()),
  );
const activityLogs = () => new DrizzleActivityLogRepository(getDb());

export function getWhatsNewStatus(): GetWhatsNewStatus {
  return new GetWhatsNewStatus(userPreferences());
}

export function markWhatsNewSeen(): MarkWhatsNewSeen {
  return new MarkWhatsNewSeen(userPreferences(), transactions());
}

export function resolveRequestContext(): ResolveRequestContext {
  return new ResolveRequestContext(members(), userPreferences());
}

export function createWorkspace(): CreateWorkspace {
  return new CreateWorkspace(
    workspaces(),
    roles(),
    members(),
    userPreferences(),
    activityLogger(),
    transactions(),
  );
}

export function renameWorkspace(): RenameWorkspace {
  return new RenameWorkspace(workspaces(), activityLogger(), transactions());
}

export function createClient(): CreateClient {
  return new CreateClient(clients(), activityLogger(), transactions());
}

export function updateClient(): UpdateClient {
  return new UpdateClient(clients(), activityLogger(), transactions());
}

export function setClientStatus(): SetClientStatus {
  return new SetClientStatus(clients(), activityLogger(), transactions());
}

export function deleteClient(): DeleteClient {
  return new DeleteClient(clients(), activityLogger(), transactions());
}

export function restoreClient(): RestoreClient {
  return new RestoreClient(clients(), activityLogger(), transactions());
}

export function listClients(): ListClients {
  return new ListClients(clients());
}

export function getClient(): GetClient {
  return new GetClient(clients(), projects());
}

export function createProject(): CreateProject {
  return new CreateProject(
    clients(),
    projects(),
    activityLogger(),
    transactions(),
  );
}

export function updateProject(): UpdateProject {
  return new UpdateProject(
    clients(),
    projects(),
    activityLogger(),
    transactions(),
  );
}

export function setProjectStatus(): SetProjectStatus {
  return new SetProjectStatus(projects(), activityLogger(), transactions());
}

export function deleteProject(): DeleteProject {
  return new DeleteProject(projects(), activityLogger(), transactions());
}

export function restoreProject(): RestoreProject {
  return new RestoreProject(projects(), activityLogger(), transactions());
}

export function getProject(): GetProject {
  return new GetProject(projects(), clients(), members());
}

export function addProjectMember(): AddProjectMember {
  return new AddProjectMember(
    projects(),
    members(),
    activityLogger(),
    transactions(),
  );
}

export function removeProjectMember(): RemoveProjectMember {
  return new RemoveProjectMember(projects(), activityLogger(), transactions());
}

export function createTask(): CreateTask {
  return new CreateTask(
    projects(),
    tasks(),
    labels(),
    activityLogger(),
    transactions(),
  );
}

export function getQuickAddOptions(): GetQuickAddOptions {
  return new GetQuickAddOptions(projects(), labels());
}

export function quickAddTask(): QuickAddTask {
  return new QuickAddTask(
    projects(),
    labels(),
    createTask(),
    createLabel(),
    systemClock,
    transactions(),
  );
}

export function getTask(): GetTask {
  return new GetTask(tasks(), labels(), members(), systemClock);
}

export function listProjectTasks(): ListProjectTasks {
  return new ListProjectTasks(projects(), tasks(), systemClock);
}

export function updateTask(): UpdateTask {
  return new UpdateTask(
    tasks(),
    labels(),
    members(),
    activityLogger(),
    transactions(),
  );
}

export function changeTaskStatus(): ChangeTaskStatus {
  return new ChangeTaskStatus(
    tasks(),
    activityLogger(),
    transactions(),
    systemClock,
  );
}

export function undoTaskStatusChange(): UndoTaskStatusChange {
  return new UndoTaskStatusChange(
    tasks(),
    activityLogs(),
    activityLogger(),
    transactions(),
  );
}

export function deleteTask(): DeleteTask {
  return new DeleteTask(tasks(), activityLogger(), transactions());
}

export function restoreTask(): RestoreTask {
  return new RestoreTask(tasks(), activityLogger(), transactions());
}

export function addChecklistItem(): AddChecklistItem {
  return new AddChecklistItem(tasks(), activityLogger(), transactions());
}

export function updateChecklistItem(): UpdateChecklistItem {
  return new UpdateChecklistItem(tasks(), activityLogger(), transactions());
}

export function deleteChecklistItem(): DeleteChecklistItem {
  return new DeleteChecklistItem(tasks(), activityLogger(), transactions());
}

export function moveChecklistItem(): MoveChecklistItem {
  return new MoveChecklistItem(tasks(), activityLogger(), transactions());
}

export function listLabels(): ListLabels {
  return new ListLabels(labels());
}

export function createLabel(): CreateLabel {
  return new CreateLabel(labels(), activityLogger(), transactions());
}

export function updateLabel(): UpdateLabel {
  return new UpdateLabel(labels(), activityLogger(), transactions());
}

export function deleteLabel(): DeleteLabel {
  return new DeleteLabel(labels(), activityLogger(), transactions());
}

export function setUpFirstProject(): SetUpFirstProject {
  return new SetUpFirstProject(createProject(), createTask(), transactions());
}

export function listActivity(): ListActivity {
  return new ListActivity(activityLogs(), members());
}

export function getEntityHistory(): GetEntityHistory {
  return new GetEntityHistory(activityLogs());
}

export function listProjects(): ListProjects {
  return new ListProjects(projects(), clients());
}

export function listRoles(): ListRoles {
  return new ListRoles(roles());
}

export function createRole(): CreateRole {
  return new CreateRole(roles(), activityLogger(), transactions());
}

export function renameRole(): RenameRole {
  return new RenameRole(roles(), activityLogger(), transactions());
}

export function updateRolePermissions(): UpdateRolePermissions {
  return new UpdateRolePermissions(roles(), activityLogger(), transactions());
}

export function deleteRole(): DeleteRole {
  return new DeleteRole(roles(), activityLogger(), transactions());
}

export function listMembers(): ListMembers {
  return new ListMembers(members(), invitations(), roles());
}

export function inviteMember(): InviteMember {
  return new InviteMember(
    members(),
    invitations(),
    roles(),
    invitationTokens,
    activityLogger(),
    transactions(),
  );
}

export function revokeInvitation(): RevokeInvitation {
  return new RevokeInvitation(invitations(), activityLogger(), transactions());
}

export function getInvitation(): GetInvitation {
  return new GetInvitation(invitations(), invitationTokens);
}

export function acceptInvitation(): AcceptInvitation {
  return new AcceptInvitation(
    invitations(),
    members(),
    userPreferences(),
    invitationTokens,
    activityLogger(),
    transactions(),
  );
}

export function changeMemberRole(): ChangeMemberRole {
  return new ChangeMemberRole(
    members(),
    roles(),
    activityLogger(),
    transactions(),
  );
}

export function setMemberStatus(): SetMemberStatus {
  return new SetMemberStatus(members(), activityLogger(), transactions());
}
