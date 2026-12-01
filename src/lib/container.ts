// Wiring lapisan: satu-satunya tempat presentation mendapat implementasi infrastructure.
import { headers } from "next/headers";
import type { AuthService } from "@/application/ports/auth-service";
import { GetEntityHistory } from "@/application/use-cases/activity/get-entity-history";
import { ListActivity } from "@/application/use-cases/activity/list-activity";
import { CreateClient } from "@/application/use-cases/client/create-client";
import { SetUpFirstProject } from "@/application/use-cases/onboarding/set-up-first-project";
import { CreateProject } from "@/application/use-cases/project/create-project";
import { CreateTask } from "@/application/use-cases/task/create-task";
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
import { getDb } from "@/infrastructure/db/client";
import { DrizzleTransactionRunner } from "@/infrastructure/db/drizzle-transaction-runner";
import { DrizzleClientRepository } from "@/infrastructure/repositories/drizzle-client-repository";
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
    new DrizzleRoleRepository(getDb()),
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

function createProject(): CreateProject {
  return new CreateProject(
    clients(),
    projects(),
    activityLogger(),
    transactions(),
  );
}

function createTask(): CreateTask {
  return new CreateTask(
    projects(),
    new DrizzleTaskRepository(getDb()),
    activityLogger(),
    transactions(),
  );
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
