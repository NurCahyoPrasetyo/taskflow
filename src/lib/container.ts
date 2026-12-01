// Wiring lapisan: satu-satunya tempat presentation mendapat implementasi infrastructure.
import { headers } from "next/headers";
import type { AuthService } from "@/application/ports/auth-service";
import { CreateClient } from "@/application/use-cases/client/create-client";
import { SetUpFirstProject } from "@/application/use-cases/onboarding/set-up-first-project";
import { CreateProject } from "@/application/use-cases/project/create-project";
import { CreateTask } from "@/application/use-cases/task/create-task";
import { GetWhatsNewStatus } from "@/application/use-cases/whats-new/get-whats-new-status";
import { MarkWhatsNewSeen } from "@/application/use-cases/whats-new/mark-whats-new-seen";
import { CreateWorkspace } from "@/application/use-cases/workspace/create-workspace";
import { RenameWorkspace } from "@/application/use-cases/workspace/rename-workspace";
import { ResolveRequestContext } from "@/application/use-cases/workspace/resolve-request-context";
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
    transactions(),
  );
}

export function renameWorkspace(): RenameWorkspace {
  return new RenameWorkspace(workspaces(), transactions());
}

export function createClient(): CreateClient {
  return new CreateClient(clients(), transactions());
}

function createProject(): CreateProject {
  return new CreateProject(clients(), projects(), transactions());
}

function createTask(): CreateTask {
  return new CreateTask(
    projects(),
    new DrizzleTaskRepository(getDb()),
    transactions(),
  );
}

export function setUpFirstProject(): SetUpFirstProject {
  return new SetUpFirstProject(createProject(), createTask(), transactions());
}
