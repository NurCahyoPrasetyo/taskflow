import { and, eq } from "drizzle-orm";
import { createDatabase } from "../../src/infrastructure/db/client";
import { loadLocalEnv } from "../../src/infrastructure/db/load-local-env";
import * as schema from "../../src/infrastructure/db/schema";

// Isi/ubah data langsung ke database dev untuk menyiapkan keadaan awal yang panjang lewat UI
// (anggota kedua, project) atau yang butuh waktu berlalu (undangan kedaluwarsa). Semua data
// ikut terhapus di global-teardown.ts karena berada di workspace milik user e2e.

/** Jalankan `work` dengan koneksi database dev sementara. */
export async function withE2eDb<T>(
  work: (db: ReturnType<typeof createDatabase>["db"]) => Promise<T>,
): Promise<T> {
  loadLocalEnv();
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL kosong; e2e butuh database dev.");
  const database = createDatabase(url);
  try {
    return await work(database.db);
  } finally {
    await database.close();
  }
}

const userIdOf = async (
  db: ReturnType<typeof createDatabase>["db"],
  email: string,
) => {
  const [row] = await db
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(eq(schema.user.email, email));
  if (!row) throw new Error(`user ${email} tidak ditemukan`);
  return row.id;
};

/**
 * Workspace milik `ownerEmail` diberi satu client dan project bernama `projectNames`
 * (alamat `project-e2e-1`, `project-e2e-2`, ...), lalu `memberEmail` dijadikan anggota dengan
 * role Member dan, bila diisi, ditambahkan ke project `assignedProject`. `memberViewAll: false`
 * mematikan "Lihat semua project" di role Member.
 */
export async function seedMemberWithProjects({
  ownerEmail,
  memberEmail,
  projectNames,
  assignedProject,
  memberViewAll = true,
}: {
  ownerEmail: string;
  memberEmail: string;
  projectNames: string[];
  assignedProject?: string;
  memberViewAll?: boolean;
}) {
  await withE2eDb(async (db) => {
    const ownerId = await userIdOf(db, ownerEmail);
    const memberId = await userIdOf(db, memberEmail);
    const [workspace] = await db
      .select({ id: schema.workspace.id })
      .from(schema.workspace)
      .where(eq(schema.workspace.ownerId, ownerId));
    const [memberRole] = await db
      .select({ id: schema.role.id })
      .from(schema.role)
      .where(
        and(
          eq(schema.role.workspaceId, workspace!.id),
          eq(schema.role.name, "Member"),
          eq(schema.role.isSystem, true),
        ),
      );

    const [client] = await db
      .insert(schema.client)
      .values({
        workspaceId: workspace!.id,
        code: "E2E",
        name: "PT Klien E2E",
        createdBy: ownerId,
      })
      .returning({ id: schema.client.id });
    const projects = await db
      .insert(schema.project)
      .values(
        projectNames.map((name, index) => ({
          workspaceId: workspace!.id,
          clientId: client!.id,
          name,
          slug: `project-e2e-${index + 1}`,
          createdBy: ownerId,
        })),
      )
      .returning({ id: schema.project.id, name: schema.project.name });

    await db.insert(schema.member).values({
      workspaceId: workspace!.id,
      userId: memberId,
      roleId: memberRole!.id,
    });
    if (assignedProject) {
      await db.insert(schema.projectMember).values({
        projectId: projects.find((p) => p.name === assignedProject)!.id,
        userId: memberId,
      });
    }
    if (!memberViewAll) {
      await db
        .update(schema.role)
        .set({ permissions: ["task.create", "task.update"] })
        .where(eq(schema.role.id, memberRole!.id));
    }
  });
}

/** Undangan tertunda untuk `email` dibuat seolah sudah lewat 7 hari. */
export async function expireInvitation(email: string) {
  await withE2eDb(async (db) => {
    await db
      .update(schema.invitation)
      .set({ expiresAt: new Date(Date.now() - 60_000) })
      .where(
        and(
          eq(schema.invitation.email, email),
          eq(schema.invitation.status, "pending"),
        ),
      );
  });
}
