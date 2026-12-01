// Data contoh untuk database dev. ID tetap + onConflictDoNothing membuat seed aman dijalankan ulang.
import { OWNER_ROLE_NAME, SYSTEM_ROLES } from "../../domain/entities/role";
import type { TaskStatus } from "../../domain/value-objects/task-status";
import type { DbExecutor } from "./client";
import {
  client,
  member,
  project,
  role,
  task,
  user,
  userPreference,
  workspace,
} from "./schema";

const seedId = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export const DEMO_USER_ID = "seed-demo-user";
export const DEMO_WORKSPACE_ID = seedId(1);

const clients = [
  {
    id: seedId(101),
    code: "NUSA",
    name: "PT Nusantara Digital",
    color: "#2563eb",
  },
  { id: seedId(102), code: "INT", name: "Internal", color: "#64748b" },
];

const projects = [
  {
    id: seedId(201),
    clientId: clients[0]!.id,
    name: "Website Company Profile",
    slug: "nusa-web",
    color: "#3b82f6",
  },
  {
    id: seedId(202),
    clientId: clients[0]!.id,
    name: "Aplikasi Kasir",
    slug: "nusa-pos",
    color: "#10b981",
  },
  {
    id: seedId(203),
    clientId: clients[1]!.id,
    name: "TaskFlow",
    slug: "taskflow",
    color: "#8b5cf6",
  },
];

const tasks: {
  project: number;
  title: string;
  status: TaskStatus;
  priority: number;
  dueDate?: string;
}[] = [
  {
    project: 0,
    title: "Revisi halaman Tentang Kami",
    status: "done",
    priority: 2,
  },
  {
    project: 0,
    title: "Ganti foto banner beranda",
    status: "in_progress",
    priority: 1,
    dueDate: "2026-12-02",
  },
  {
    project: 0,
    title: "Perbaiki form kontak tidak terkirim",
    status: "blocked",
    priority: 0,
    dueDate: "2026-12-01",
  },
  {
    project: 1,
    title: "Laporan penjualan per kasir",
    status: "todo",
    priority: 2,
    dueDate: "2026-12-05",
  },
  {
    project: 1,
    title: "Cetak struk ukuran 58mm",
    status: "in_progress",
    priority: 1,
  },
  {
    project: 1,
    title: "Import daftar produk dari Excel",
    status: "todo",
    priority: 3,
  },
  { project: 1, title: "Diskon per item", status: "dropped", priority: 4 },
  { project: 2, title: "Setup database", status: "done", priority: 1 },
  {
    project: 2,
    title: "Halaman masuk dan daftar",
    status: "todo",
    priority: 1,
    dueDate: "2026-12-03",
  },
  {
    project: 2,
    title: "Board kanban",
    status: "todo",
    priority: 2,
    dueDate: "2026-12-10",
  },
];

export async function seedDemoData(db: DbExecutor) {
  await db
    .insert(user)
    .values({ id: DEMO_USER_ID, name: "Demo", email: "demo@taskflow.local" })
    .onConflictDoNothing();

  await db
    .insert(workspace)
    .values({
      id: DEMO_WORKSPACE_ID,
      name: "Workspace Demo",
      slug: "demo",
      ownerId: DEMO_USER_ID,
    })
    .onConflictDoNothing();

  const roles = SYSTEM_ROLES.map((draft, i) => ({
    ...draft,
    id: seedId(11 + i),
    workspaceId: DEMO_WORKSPACE_ID,
  }));
  await db.insert(role).values(roles).onConflictDoNothing();

  await db
    .insert(member)
    .values({
      id: seedId(21),
      workspaceId: DEMO_WORKSPACE_ID,
      userId: DEMO_USER_ID,
      roleId: roles.find((r) => r.name === OWNER_ROLE_NAME)!.id,
    })
    .onConflictDoNothing();

  await db
    .insert(userPreference)
    .values({ userId: DEMO_USER_ID, defaultWorkspaceId: DEMO_WORKSPACE_ID })
    .onConflictDoNothing();

  await db
    .insert(client)
    .values(
      clients.map((c) => ({
        ...c,
        workspaceId: DEMO_WORKSPACE_ID,
        createdBy: DEMO_USER_ID,
      })),
    )
    .onConflictDoNothing();

  await db
    .insert(project)
    .values(
      projects.map((p) => ({
        ...p,
        workspaceId: DEMO_WORKSPACE_ID,
        createdBy: DEMO_USER_ID,
      })),
    )
    .onConflictDoNothing();

  const now = new Date();
  await db
    .insert(task)
    .values(
      tasks.map((t, i) => ({
        id: seedId(301 + i),
        workspaceId: DEMO_WORKSPACE_ID,
        projectId: projects[t.project]!.id,
        title: t.title,
        status: t.status,
        priority: t.priority,
        dueDate: t.dueDate,
        position: i + 1,
        assigneeId: DEMO_USER_ID,
        createdBy: DEMO_USER_ID,
        startedAt: t.status === "todo" ? null : now,
        completedAt: t.status === "done" || t.status === "dropped" ? now : null,
      })),
    )
    .onConflictDoNothing();

  return {
    clients: clients.length,
    projects: projects.length,
    tasks: tasks.length,
  };
}
