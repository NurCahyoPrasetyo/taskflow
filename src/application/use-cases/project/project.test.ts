import { describe, expect, it } from "vitest";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ProjectAliasTakenError,
} from "@/domain/errors/domain-error";
import { directTx, InMemoryStore } from "../../testing/in-memory-repositories";
import { AddProjectMember } from "./add-project-member";
import { CreateProject } from "./create-project";
import { DeleteProject } from "./delete-project";
import { GetProject } from "./get-project";
import { ListProjects } from "./list-projects";
import { RemoveProjectMember } from "./remove-project-member";
import { RestoreProject } from "./restore-project";
import { SetProjectStatus } from "./set-project-status";
import { UpdateProject } from "./update-project";

const projectUseCases = (store: InMemoryStore) => {
  const deps = [
    store.projectRepository,
    store.activityLogger,
    directTx,
  ] as const;
  return {
    create: new CreateProject(
      store.clientRepository,
      store.projectRepository,
      store.activityLogger,
      directTx,
    ),
    update: new UpdateProject(
      store.clientRepository,
      store.projectRepository,
      store.activityLogger,
      directTx,
    ),
    setStatus: new SetProjectStatus(...deps),
    remove: new DeleteProject(...deps),
    restore: new RestoreProject(...deps),
    addMember: new AddProjectMember(
      store.projectRepository,
      store.memberRepository,
      store.activityLogger,
      directTx,
    ),
    removeMember: new RemoveProjectMember(...deps),
    list: new ListProjects(store.projectRepository, store.clientRepository),
    get: new GetProject(
      store.projectRepository,
      store.clientRepository,
      store.memberRepository,
    ),
  };
};

function setup(roleName: "Owner" | "Admin" | "Member" = "Admin") {
  const store = new InMemoryStore();
  const ctx = store.addWorkspace("user-1", roleName);
  const client = store.addClient(ctx.workspaceId, {
    code: "BOSS",
    name: "PT Boss",
  });
  return { store, ctx, client, ...projectUseCases(store) };
}

/** Matikan `project.view_all` di role Member bawaan workspace. */
function turnOffViewAll(store: InMemoryStore, workspaceId: string) {
  const role = store.roles.find(
    (r) => r.workspaceId === workspaceId && r.name === "Member",
  )!;
  role.permissions = role.permissions.filter((p) => p !== "project.view_all");
}

describe("CreateProject", () => {
  it("menyimpan semua isian, alias dinormalkan, lalu mencatat log", async () => {
    const { store, ctx, client, create } = setup();

    const project = await create.execute(ctx, {
      clientId: client.id,
      name: "BOSS - catalog",
      description: "Katalog produk",
      color: "#16A34A",
      repoUrl: "github.com/boss/catalog",
      stageUrl: "https://stage.boss.id",
      aliases: "Boos, BOSS, boss-category, boos",
    });

    expect(project.slug).toBe("boss-catalog");
    expect(store.projects[0]).toMatchObject({
      description: "Katalog produk",
      color: "#16a34a",
      repoUrl: "https://github.com/boss/catalog",
      stageUrl: "https://stage.boss.id",
      prodUrl: null,
      status: "active",
    });
    expect(
      await store.projectRepository.listAliases(ctx.workspaceId, project.id),
    ).toEqual(["boos", "boss", "boss-category"]);
    expect(store.activityLogs).toEqual([
      expect.objectContaining({
        entityType: "project",
        action: "created",
        summary: 'User user-1 membuat project "BOSS - catalog"',
      }),
    ]);
    expect(store.activityLogs[0]!.changes).toMatchObject({
      aliases: { before: null, after: ["boos", "boss", "boss-category"] },
    });
  });

  it("alamat bentrok: kosong diberi angka, yang diketik ditolak", async () => {
    const { ctx, client, create } = setup();
    await create.execute(ctx, { clientId: client.id, name: "Website" });

    await expect(
      create.execute(ctx, { clientId: client.id, name: "Website" }),
    ).resolves.toMatchObject({ slug: "website-2" });
    await expect(
      create.execute(ctx, {
        clientId: client.id,
        name: "Lain",
        slug: "Website",
      }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("alias unik per workspace tanpa beda huruf besar/kecil", async () => {
    const { store, ctx, client, create } = setup();
    await create.execute(ctx, {
      clientId: client.id,
      name: "Procure Sign",
      aliases: "PROCURE SIGN, procure-sig",
    });

    const error = await create
      .execute(ctx, {
        clientId: client.id,
        name: "Procure Lain",
        aliases: "po, Procure-SIG",
      })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ProjectAliasTakenError);
    expect(error).toMatchObject({ alias: "procure-sig" });
    expect(store.projects).toHaveLength(1);

    // Workspace lain boleh memakai alias yang sama.
    const other = store.addWorkspace("user-2", "Owner");
    const otherClient = store.addClient(other.workspaceId, {
      code: "X",
      name: "X",
    });
    await expect(
      create.execute(other, {
        clientId: otherClient.id,
        name: "Procure",
        aliases: "procure sign",
      }),
    ).resolves.toBeDefined();
  });

  it("menolak link dan warna yang formatnya salah", async () => {
    const { ctx, client, create } = setup();
    for (const input of [
      { repoUrl: "bukan link" },
      { stageUrl: "ftp://stage.contoh.com" },
      { color: "hijau" },
    ]) {
      await expect(
        create.execute(ctx, { clientId: client.id, name: "A", ...input }),
      ).rejects.toThrow();
    }
  });

  it("client workspace lain dianggap tidak ada; Member ditolak", async () => {
    const { store, ctx, create } = setup();
    const other = store.addWorkspace("user-2", "Owner");
    const foreign = store.addClient(other.workspaceId, {
      code: "X",
      name: "X",
    });
    await expect(
      create.execute(ctx, { clientId: foreign.id, name: "Web" }),
    ).rejects.toBeInstanceOf(NotFoundError);

    const member = store.addMember(ctx.workspaceId, "user-3", "Member");
    const client = store.clients[0]!;
    await expect(
      create.execute(member, { clientId: client.id, name: "Web" }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("UpdateProject", () => {
  async function created() {
    const s = setup();
    const project = await s.create.execute(s.ctx, {
      clientId: s.client.id,
      name: "Website",
      aliases: "web",
    });
    const base = {
      projectId: project.id,
      clientId: s.client.id,
      name: "Website",
      slug: "website",
      aliases: "web",
    };
    return { ...s, project, base };
  }

  it("mengubah isian dan alias, hanya yang berubah dicatat", async () => {
    const { store, ctx, update, base } = await created();

    const result = await update.execute(ctx, {
      ...base,
      prodUrl: "website.boss.id",
      aliases: "WEB, web-boss",
    });

    expect(result.changed).toBe(true);
    expect(result.project).toMatchObject({
      prodUrl: "https://website.boss.id",
      aliases: ["web", "web-boss"],
    });
    expect(store.activityLogs.at(-1)).toMatchObject({
      action: "updated",
      summary: 'User user-1 mengubah project "Website"',
      changes: {
        prodUrl: { before: null, after: "https://website.boss.id" },
        aliases: { before: ["web"], after: ["web", "web-boss"] },
      },
    });
  });

  it("tanpa perubahan tidak menulis log; urutan alias tidak dihitung", async () => {
    const { store, ctx, create, client, update, base } = await created();
    const second = await create.execute(ctx, {
      clientId: client.id,
      name: "Kasir",
      aliases: "b, a",
    });
    const logs = store.activityLogs.length;

    await expect(
      update.execute(ctx, { ...base, aliases: " Web " }),
    ).resolves.toMatchObject({ changed: false });
    await expect(
      update.execute(ctx, {
        projectId: second.id,
        clientId: client.id,
        name: "Kasir",
        slug: "kasir",
        aliases: "A,B",
      }),
    ).resolves.toMatchObject({ changed: false });
    expect(store.activityLogs).toHaveLength(logs);
  });

  it("alias atau alamat milik project lain ditolak", async () => {
    const { ctx, create, client, update, base } = await created();
    await create.execute(ctx, {
      clientId: client.id,
      name: "Kasir",
      aliases: "pos",
    });

    await expect(
      update.execute(ctx, { ...base, aliases: "web, POS" }),
    ).rejects.toBeInstanceOf(ProjectAliasTakenError);
    await expect(
      update.execute(ctx, { ...base, slug: "kasir" }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("alias project yang dihapus tetap miliknya", async () => {
    const { ctx, create, client, remove, project } = await created();
    await remove.execute(ctx, { projectId: project.id });
    await expect(
      create.execute(ctx, {
        clientId: client.id,
        name: "Web Baru",
        aliases: "web",
      }),
    ).rejects.toBeInstanceOf(ProjectAliasTakenError);
  });

  it("ganti client dan nama memakai kalimat nama lama → baru", async () => {
    const { store, ctx, update, base } = await created();
    const other = store.addClient(ctx.workspaceId, {
      code: "NUSA",
      name: "Nusa",
    });

    await update.execute(ctx, { ...base, name: "Web Toko" });
    expect(store.activityLogs.at(-1)?.summary).toBe(
      'User user-1 mengubah nama project dari "Website" menjadi "Web Toko"',
    );
    await update.execute(ctx, {
      ...base,
      name: "Web Toko",
      clientId: other.id,
    });
    expect(store.projects[0]!.clientId).toBe(other.id);
  });
});

describe("SetProjectStatus, DeleteProject & RestoreProject", () => {
  it("arsipkan lalu aktifkan lagi; daftar bawaan hanya project aktif", async () => {
    const { store, ctx, client, create, setStatus, list } = setup();
    const { id } = await create.execute(ctx, {
      clientId: client.id,
      name: "Lama",
    });

    await setStatus.execute(ctx, { projectId: id, status: "archived" });
    expect((await list.execute(ctx)).projects).toEqual([]);
    expect(
      (await list.execute(ctx, { status: "archived" })).projects,
    ).toHaveLength(1);
    await expect(
      setStatus.execute(ctx, { projectId: id, status: "archived" }),
    ).resolves.toEqual({ changed: false });

    await setStatus.execute(ctx, { projectId: id, status: "active" });
    expect(store.activityLogs.slice(1).map((log) => log.summary)).toEqual([
      'User user-1 mengarsipkan project "Lama"',
      'User user-1 mengaktifkan lagi project "Lama"',
    ]);
  });

  it("hapus lalu pulihkan dengan log masing-masing", async () => {
    const { store, ctx, client, create, remove, restore, list, get } = setup();
    const { id, slug } = await create.execute(ctx, {
      clientId: client.id,
      name: "Website",
    });

    await remove.execute(ctx, { projectId: id });
    expect((await list.execute(ctx, { status: "all" })).projects).toEqual([]);
    await expect(get.execute(ctx, { slug })).rejects.toBeInstanceOf(
      NotFoundError,
    );
    await expect(remove.execute(ctx, { projectId: id })).rejects.toBeInstanceOf(
      NotFoundError,
    );

    await restore.execute(ctx, { projectId: id });
    expect((await list.execute(ctx)).projects).toHaveLength(1);
    expect(store.activityLogs.slice(1).map((log) => log.action)).toEqual([
      "deleted",
      "restored",
    ]);
  });

  it("Member tanpa project.manage ditolak", async () => {
    const { store, ctx, setStatus, remove } = setup("Member");
    const project = store.addProject(ctx.workspaceId, {
      clientId: store.clients[0]!.id,
      name: "Web",
    });
    await expect(
      setStatus.execute(ctx, { projectId: project.id, status: "archived" }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      remove.execute(ctx, { projectId: project.id }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("ListProjects", () => {
  it("mencari nama, alamat, atau alias; filter rusak diabaikan", async () => {
    const { ctx, client, create, list } = setup();
    await create.execute(ctx, {
      clientId: client.id,
      name: "BOSS - catalog",
      aliases: "boos",
    });
    await create.execute(ctx, { clientId: client.id, name: "Landing" });

    const names = async (input: { search?: string; status?: string }) =>
      (await list.execute(ctx, input)).projects.map((p) => p.name);
    expect(await names({ search: "BOOS" })).toEqual(["BOSS - catalog"]);
    expect(await names({ search: "landing" })).toEqual(["Landing"]);
    const all = await list.execute(ctx, { status: "hapus" });
    expect(all.filter).toEqual({ search: undefined, status: "active" });
    expect(all.projects[0]).toMatchObject({
      clientName: "PT Boss",
      clientCode: "BOSS",
    });
  });

  it("pilihan client hanya client aktif dan hanya untuk project.manage", async () => {
    const { store, ctx, list } = setup();
    store.addClient(ctx.workspaceId, {
      code: "OFF",
      name: "Nonaktif",
      isActive: false,
    });

    const admin = await list.execute(ctx);
    expect(admin.canManage).toBe(true);
    expect(admin.clientOptions.map((c) => c.code)).toEqual(["BOSS"]);

    const member = store.addMember(ctx.workspaceId, "user-2", "Member");
    const result = await list.execute(member);
    expect(result.canManage).toBe(false);
    expect(result.clientOptions).toEqual([]);
  });
});

describe("Anggota project", () => {
  it("anggota yang ditambahkan bisa melihat project tanpa project.view_all", async () => {
    const { store, ctx, client, create, addMember, removeMember, get, list } =
      setup("Owner");
    turnOffViewAll(store, ctx.workspaceId);
    const website = await create.execute(ctx, {
      clientId: client.id,
      name: "Website",
    });
    await create.execute(ctx, { clientId: client.id, name: "Kasir" });
    store.userNames.set("user-2", "Gita");
    const gita = store.addMember(ctx.workspaceId, "user-2", "Member");

    // Belum ditambahkan: tidak melihat apa pun.
    expect((await list.execute(gita)).projects).toEqual([]);
    await expect(
      get.execute(gita, { slug: website.slug }),
    ).rejects.toBeInstanceOf(NotFoundError);

    const before = await get.execute(ctx, { slug: website.slug });
    expect(before.memberOptions.map((m) => m.name)).toEqual([
      "Gita",
      "User user-1",
    ]);
    await addMember.execute(ctx, {
      projectId: website.id,
      memberId: gita.memberId,
    });

    const visible = await list.execute(gita);
    expect(visible.viewAll).toBe(false);
    expect(visible.projects.map((p) => p.name)).toEqual(["Website"]);
    const page = await get.execute(gita, { slug: website.slug });
    expect(page.members.map((m) => m.name)).toEqual(["Gita"]);
    expect(page.canManage).toBe(false);
    expect(page.memberOptions).toEqual([]);
    const after = await get.execute(ctx, { slug: website.slug });
    expect(after.memberOptions.map((m) => m.name)).toEqual(["User user-1"]);

    await removeMember.execute(ctx, {
      projectId: website.id,
      userId: "user-2",
    });
    expect((await list.execute(gita)).projects).toEqual([]);
    expect(store.activityLogs.slice(-2).map((log) => log.summary)).toEqual([
      'User user-1 menambahkan Gita ke project "Website"',
      'User user-1 mengeluarkan Gita dari project "Website"',
    ]);
  });

  it("menambahkan dua kali tidak dicatat ulang; anggota nonaktif ditolak", async () => {
    const { store, ctx, client, create, addMember } = setup();
    const { id } = await create.execute(ctx, {
      clientId: client.id,
      name: "Web",
    });
    const gita = store.addMember(ctx.workspaceId, "user-2", "Member");

    await addMember.execute(ctx, { projectId: id, memberId: gita.memberId });
    await expect(
      addMember.execute(ctx, { projectId: id, memberId: gita.memberId }),
    ).resolves.toMatchObject({ changed: false });
    expect(
      store.activityLogs.filter((log) => log.action === "member_added"),
    ).toHaveLength(1);

    const budi = store.addMember(ctx.workspaceId, "user-3", "Member");
    store.members.find((m) => m.id === budi.memberId)!.status = "inactive";
    await expect(
      addMember.execute(ctx, { projectId: id, memberId: budi.memberId }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("anggota workspace lain dan user yang bukan anggota project ditolak", async () => {
    const { store, ctx, client, create, addMember, removeMember } = setup();
    const { id } = await create.execute(ctx, {
      clientId: client.id,
      name: "Web",
    });
    const other = store.addWorkspace("user-9", "Owner");

    await expect(
      addMember.execute(ctx, { projectId: id, memberId: other.memberId }),
    ).rejects.toBeInstanceOf(NotFoundError);
    await expect(
      removeMember.execute(ctx, { projectId: id, userId: "user-9" }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("Member tanpa project.manage tidak bisa mengatur anggota", async () => {
    const { store, ctx, addMember } = setup("Member");
    const project = store.addProject(ctx.workspaceId, {
      clientId: store.clients[0]!.id,
      name: "Web",
    });
    await expect(
      addMember.execute(ctx, {
        projectId: project.id,
        memberId: ctx.memberId,
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("GetProject", () => {
  it("menampilkan client, alias, dan pilihan client termasuk client nonaktif miliknya", async () => {
    const { store, ctx, client, create, get } = setup();
    const { slug } = await create.execute(ctx, {
      clientId: client.id,
      name: "Website",
      aliases: "web",
    });
    store.clients[0]!.isActive = false;
    store.addClient(ctx.workspaceId, { code: "NUSA", name: "Nusa" });

    const page = await get.execute(ctx, { slug });

    expect(page.project).toMatchObject({ name: "Website", aliases: ["web"] });
    expect(page.client).toMatchObject({ code: "BOSS", name: "PT Boss" });
    expect(page.clientOptions.map((c) => c.code)).toEqual(["NUSA", "BOSS"]);
    expect(page.canManage).toBe(true);
  });

  it("alamat rusak atau project workspace lain dianggap tidak ada", async () => {
    const { store, ctx, get } = setup();
    const other = store.addWorkspace("user-2", "Owner");
    const foreignClient = store.addClient(other.workspaceId, {
      code: "X",
      name: "X",
    });
    store.addProject(other.workspaceId, {
      clientId: foreignClient.id,
      name: "Rahasia",
    });

    for (const slug of ["", "rahasia", "x".repeat(200)]) {
      await expect(get.execute(ctx, { slug })).rejects.toBeInstanceOf(
        NotFoundError,
      );
    }
  });
});
