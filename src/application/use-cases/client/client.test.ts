import { describe, expect, it } from "vitest";
import {
  ClientInUseError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "@/domain/errors/domain-error";
import { ListProjects } from "../project/list-projects";
import { directTx, InMemoryStore } from "../../testing/in-memory-repositories";
import { CreateClient } from "./create-client";
import { DeleteClient } from "./delete-client";
import { GetClient } from "./get-client";
import { ListClients } from "./list-clients";
import { RestoreClient } from "./restore-client";
import { SetClientStatus } from "./set-client-status";
import { UpdateClient } from "./update-client";

const clientUseCases = (store: InMemoryStore) => {
  const deps = [
    store.clientRepository,
    store.activityLogger,
    directTx,
  ] as const;
  return {
    create: new CreateClient(...deps),
    update: new UpdateClient(...deps),
    setStatus: new SetClientStatus(...deps),
    remove: new DeleteClient(...deps),
    restore: new RestoreClient(...deps),
    list: new ListClients(store.clientRepository),
    get: new GetClient(store.clientRepository, store.projectRepository),
  };
};

function setup(roleName: "Owner" | "Admin" | "Member" = "Admin") {
  const store = new InMemoryStore();
  const ctx = store.addWorkspace("user-1", roleName);
  return { store, ctx, ...clientUseCases(store) };
}

const nusantara = {
  name: "PT Nusantara Digital",
  code: "nusa",
  picName: "Budi",
  email: "budi@nusantara.id",
  phone: "0812-3456-7890",
  color: "#2563EB",
  notes: "Tagihan tiap tanggal 5.",
};

describe("CreateClient", () => {
  it("menyimpan semua isian, menormalkan kode dan warna, lalu mencatat log", async () => {
    const { store, ctx, create } = setup();

    const client = await create.execute(ctx, nusantara);

    expect(client).toMatchObject({
      code: "NUSA",
      name: "PT Nusantara Digital",
    });
    expect(store.clients[0]).toMatchObject({
      workspaceId: ctx.workspaceId,
      picName: "Budi",
      email: "budi@nusantara.id",
      phone: "0812-3456-7890",
      color: "#2563eb",
      notes: "Tagihan tiap tanggal 5.",
      isActive: true,
    });
    expect(store.activityLogs).toEqual([
      expect.objectContaining({
        entityType: "client",
        entityId: client.id,
        action: "created",
        summary: 'User user-1 menambahkan client "PT Nusantara Digital"',
      }),
    ]);
    expect(store.activityLogs[0]!.changes).toMatchObject({
      code: { before: null, after: "NUSA" },
      picName: { before: null, after: "Budi" },
    });
  });

  it("isian pilihan yang kosong disimpan sebagai kosong (null)", async () => {
    const { store, ctx, create } = setup();
    await create.execute(ctx, { name: "Internal", picName: "  ", email: "" });
    expect(store.clients[0]).toMatchObject({
      code: "INTE",
      picName: null,
      email: null,
    });
  });

  it("kode duplikat ditolak, termasuk kode client yang sudah dihapus", async () => {
    const { store, ctx, create, remove } = setup();
    const first = await create.execute(ctx, nusantara);

    await expect(
      create.execute(ctx, { name: "Nusa Lain", code: "NUSA" }),
    ).rejects.toBeInstanceOf(ConflictError);

    await remove.execute(ctx, { clientId: first.id });
    await expect(
      create.execute(ctx, { name: "Nusa Lain", code: "nusa" }),
    ).rejects.toBeInstanceOf(ConflictError);
    expect(store.clients).toHaveLength(1);
  });

  it("menolak email dan warna yang formatnya salah", async () => {
    const { ctx, create } = setup();
    await expect(
      create.execute(ctx, { name: "A", email: "bukan-email" }),
    ).rejects.toThrow();
    await expect(
      create.execute(ctx, { name: "A", color: "biru" }),
    ).rejects.toThrow();
  });

  it("Member tanpa client.manage ditolak", async () => {
    const { store, ctx, create } = setup("Member");
    await expect(create.execute(ctx, nusantara)).rejects.toBeInstanceOf(
      ForbiddenError,
    );
    expect(store.clients).toEqual([]);
  });
});

describe("UpdateClient", () => {
  it("mengubah isian dan mencatat hanya field yang berubah", async () => {
    const { store, ctx, create, update } = setup();
    const { id } = await create.execute(ctx, nusantara);

    const result = await update.execute(ctx, {
      ...nusantara,
      clientId: id,
      picName: "Sari",
      phone: "",
    });

    expect(result.changed).toBe(true);
    expect(result.client).toMatchObject({ picName: "Sari", phone: null });
    expect(store.clients[0]).toMatchObject({ picName: "Sari", phone: null });
    expect(store.activityLogs.at(-1)).toMatchObject({
      action: "updated",
      summary: 'User user-1 mengubah client "PT Nusantara Digital"',
      changes: {
        picName: { before: "Budi", after: "Sari" },
        phone: { before: "0812-3456-7890", after: null },
      },
    });
  });

  it("ganti nama memakai kalimat nama lama → baru", async () => {
    const { store, ctx, create, update } = setup();
    const { id } = await create.execute(ctx, nusantara);

    await update.execute(ctx, { ...nusantara, clientId: id, name: "Nusa" });

    expect(store.activityLogs.at(-1)?.summary).toBe(
      'User user-1 mengubah nama client dari "PT Nusantara Digital" menjadi "Nusa"',
    );
  });

  it("tanpa perubahan tidak menulis log", async () => {
    const { store, ctx, create, update } = setup();
    const { id } = await create.execute(ctx, nusantara);

    const result = await update.execute(ctx, { ...nusantara, clientId: id });

    expect(result.changed).toBe(false);
    expect(store.activityLogs).toHaveLength(1);
  });

  it("kode milik client lain ditolak, kode sendiri boleh tetap", async () => {
    const { ctx, create, update } = setup();
    await create.execute(ctx, { name: "Sarfat", code: "SARF" });
    const { id } = await create.execute(ctx, nusantara);

    await expect(
      update.execute(ctx, { ...nusantara, clientId: id, code: "sarf" }),
    ).rejects.toBeInstanceOf(ConflictError);
    await expect(
      update.execute(ctx, { ...nusantara, clientId: id, notes: "Baru" }),
    ).resolves.toMatchObject({ changed: true });
  });

  it("kode wajib diisi saat mengubah", async () => {
    const { ctx, create, update } = setup();
    const { id } = await create.execute(ctx, nusantara);
    await expect(
      update.execute(ctx, { ...nusantara, clientId: id, code: "" }),
    ).rejects.toThrow();
  });

  it("client workspace lain dianggap tidak ada", async () => {
    const { store, ctx, update } = setup();
    const other = store.addWorkspace("user-2", "Owner");
    const foreign = await clientUseCases(store).create.execute(
      other,
      nusantara,
    );

    await expect(
      update.execute(ctx, { ...nusantara, clientId: foreign.id, name: "X" }),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(store.clients[0]!.name).toBe("PT Nusantara Digital");
  });
});

describe("SetClientStatus", () => {
  it("menonaktifkan dan mengaktifkan lagi dengan log masing-masing", async () => {
    const { store, ctx, create, setStatus, list } = setup();
    const { id } = await create.execute(ctx, nusantara);

    await setStatus.execute(ctx, { clientId: id, isActive: false });
    expect(store.clients[0]!.isActive).toBe(false);
    expect(
      (await list.execute(ctx, { status: "active" })).clients,
    ).toHaveLength(0);
    expect(
      (await list.execute(ctx, { status: "inactive" })).clients,
    ).toHaveLength(1);

    await setStatus.execute(ctx, { clientId: id, isActive: true });
    expect(store.activityLogs.slice(1).map((log) => log.summary)).toEqual([
      'User user-1 menonaktifkan client "PT Nusantara Digital"',
      'User user-1 mengaktifkan lagi client "PT Nusantara Digital"',
    ]);
  });

  it("status yang sama tidak dicatat lagi", async () => {
    const { store, ctx, create, setStatus } = setup();
    const { id } = await create.execute(ctx, nusantara);
    await expect(
      setStatus.execute(ctx, { clientId: id, isActive: true }),
    ).resolves.toEqual({ changed: false });
    expect(store.activityLogs).toHaveLength(1);
  });

  it("Member tanpa client.manage ditolak", async () => {
    const { store, ctx, setStatus } = setup("Member");
    const client = store.addClient(ctx.workspaceId, nusantara);
    await expect(
      setStatus.execute(ctx, { clientId: client.id, isActive: false }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("DeleteClient & RestoreClient", () => {
  it("client dengan project aktif tidak bisa dihapus", async () => {
    const { store, ctx, create, remove } = setup();
    const { id } = await create.execute(ctx, nusantara);
    store.addProject(ctx.workspaceId, { clientId: id, name: "Website" });
    store.addProject(ctx.workspaceId, { clientId: id, name: "Aplikasi" });

    await expect(remove.execute(ctx, { clientId: id })).rejects.toEqual(
      new ClientInUseError(2),
    );
    expect(store.clients[0]!.deletedAt).toBeNull();
    expect(store.activityLogs).toHaveLength(1);
  });

  it("client yang project-nya sudah diarsipkan boleh dihapus lalu dipulihkan", async () => {
    const { store, ctx, create, remove, restore, list } = setup();
    const { id } = await create.execute(ctx, nusantara);
    store.addProject(ctx.workspaceId, {
      clientId: id,
      name: "Website Lama",
      status: "archived",
    });

    await remove.execute(ctx, { clientId: id });
    expect(store.clients[0]!.deletedAt).toBeInstanceOf(Date);
    expect((await list.execute(ctx)).clients).toEqual([]);

    await restore.execute(ctx, { clientId: id });
    expect((await list.execute(ctx)).clients).toHaveLength(1);
    expect(store.activityLogs.slice(1)).toEqual([
      expect.objectContaining({
        action: "deleted",
        summary: 'User user-1 menghapus client "PT Nusantara Digital"',
      }),
      expect.objectContaining({
        action: "restored",
        summary: 'User user-1 memulihkan client "PT Nusantara Digital"',
      }),
    ]);
  });

  it("client yang belum dihapus tidak bisa dipulihkan", async () => {
    const { ctx, create, restore } = setup();
    const { id } = await create.execute(ctx, nusantara);
    await expect(restore.execute(ctx, { clientId: id })).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it("Member tanpa client.manage ditolak", async () => {
    const { store, ctx, remove } = setup("Member");
    const client = store.addClient(ctx.workspaceId, nusantara);
    await expect(
      remove.execute(ctx, { clientId: client.id }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("ListClients", () => {
  it("mencari kode, nama, atau PIC dan menghitung project aktif", async () => {
    const { store, ctx, create, list } = setup();
    const nusa = await create.execute(ctx, nusantara);
    await create.execute(ctx, { name: "Sarfat Ranch", picName: "Dewi" });
    store.addProject(ctx.workspaceId, { clientId: nusa.id, name: "Website" });
    store.addProject(ctx.workspaceId, {
      clientId: nusa.id,
      name: "Lama",
      status: "archived",
    });

    const all = await list.execute(ctx);
    expect(
      all.clients.map(({ name, activeProjectCount }) => ({
        name,
        activeProjectCount,
      })),
    ).toEqual([
      { name: "PT Nusantara Digital", activeProjectCount: 1 },
      { name: "Sarfat Ranch", activeProjectCount: 0 },
    ]);
    expect(all.canManage).toBe(true);

    for (const search of ["nusa", "budi", "DEWI"]) {
      expect((await list.execute(ctx, { search })).clients).toHaveLength(1);
    }
  });

  it("filter dari URL yang rusak diabaikan; Member boleh melihat tanpa mengubah", async () => {
    const { store, ctx, list } = setup("Member");
    store.addClient(ctx.workspaceId, nusantara);

    const result = await list.execute(ctx, { status: "hapus" });

    expect(result.filter).toEqual({ search: undefined, status: undefined });
    expect(result.clients).toHaveLength(1);
    expect(result.canManage).toBe(false);
  });
});

describe("GetClient", () => {
  it("menampilkan project client yang terlihat oleh user", async () => {
    const { store, ctx, get } = setup("Owner");
    const client = store.addClient(ctx.workspaceId, nusantara);
    const other = store.addClient(ctx.workspaceId, { code: "X", name: "X" });
    const website = store.addProject(ctx.workspaceId, {
      clientId: client.id,
      name: "Website",
    });
    store.addProject(ctx.workspaceId, { clientId: client.id, name: "Kasir" });
    store.addProject(ctx.workspaceId, { clientId: other.id, name: "Lain" });

    const owner = await get.execute(ctx, { clientId: client.id });
    expect(owner.projects.map((p) => p.name)).toEqual(["Kasir", "Website"]);
    expect(owner.canManage).toBe(true);

    // Member tanpa project.view_all hanya melihat project tempat ia ditambahkan.
    const member = store.addMember(ctx.workspaceId, "user-2", "Member");
    const role = store.roles.find(
      (r) => r.id === member.roleId && r.workspaceId === ctx.workspaceId,
    )!;
    role.permissions = role.permissions.filter((p) => p !== "project.view_all");
    store.projectMembers.push({ projectId: website.id, userId: "user-2" });
    const fresh = store.contextOf(
      store.members.find((m) => m.userId === "user-2")!,
    );

    const result = await get.execute(fresh, { clientId: client.id });
    expect(result.projects.map((p) => p.name)).toEqual(["Website"]);
    expect(result.viewAllProjects).toBe(false);
    expect(result.canManage).toBe(false);
    // Halaman Project memakai aturan yang sama.
    const projects = await new ListProjects(
      store.projectRepository,
      store.clientRepository,
    ).execute(fresh);
    expect(projects.projects.map((p) => p.name)).toEqual(["Website"]);
  });

  it("client yang dihapus atau milik workspace lain dianggap tidak ada", async () => {
    const { store, ctx, get } = setup();
    const deleted = store.addClient(ctx.workspaceId, {
      ...nusantara,
      deletedAt: new Date(),
    });
    const other = store.addWorkspace("user-2", "Owner");
    const foreign = store.addClient(other.workspaceId, nusantara);

    for (const clientId of [deleted.id, foreign.id]) {
      await expect(get.execute(ctx, { clientId })).rejects.toBeInstanceOf(
        NotFoundError,
      );
    }
  });
});
