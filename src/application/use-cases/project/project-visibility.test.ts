import { describe, expect, it } from "vitest";
import { NotFoundError } from "@/domain/errors/domain-error";
import { directTx, InMemoryStore } from "../../testing/in-memory-repositories";
import { CreateTask } from "../task/create-task";
import { ListProjects } from "./list-projects";

/** Workspace dengan dua project; Member hanya ditambahkan ke "Website Toko". */
function setup() {
  const store = new InMemoryStore();
  const owner = store.addWorkspace("owner", "Owner");
  const client = {
    id: store.nextId(),
    workspaceId: owner.workspaceId,
    code: "NUSA",
    name: "PT Nusantara",
  };
  store.clients.push(client);
  const project = (name: string) => {
    const created = {
      id: store.nextId(),
      workspaceId: owner.workspaceId,
      clientId: client.id,
      name,
      slug: name.toLowerCase().replaceAll(" ", "-"),
    };
    store.projects.push(created);
    return created;
  };
  const website = project("Website Toko");
  const kasir = project("Aplikasi Kasir");
  store.projectMembers.push({ projectId: website.id, userId: "member" });
  const turnOffViewAll = () => {
    const role = store.roles.find(
      (r) => r.workspaceId === owner.workspaceId && r.name === "Member",
    )!;
    role.permissions = role.permissions.filter((p) => p !== "project.view_all");
  };
  return { store, owner, website, kasir, turnOffViewAll };
}

const names = (result: { projects: { name: string }[] }) =>
  result.projects.map((p) => p.name);

describe("ListProjects", () => {
  it("Member bawaan melihat semua project", async () => {
    const { store, owner } = setup();
    const member = store.addMember(owner.workspaceId, "member", "Member");

    const result = await new ListProjects(store.projectRepository).execute(
      member,
    );

    expect(result.viewAll).toBe(true);
    expect(names(result)).toEqual(["Aplikasi Kasir", "Website Toko"]);
    expect(result.projects[0]).toMatchObject({ clientName: "PT Nusantara" });
  });

  it("project.view_all dimatikan: Member hanya melihat project tempat ia ditugaskan", async () => {
    const { store, owner, turnOffViewAll } = setup();
    turnOffViewAll();
    const member = store.addMember(owner.workspaceId, "member", "Member");
    const list = new ListProjects(store.projectRepository);

    const result = await list.execute(member);

    expect(result.viewAll).toBe(false);
    expect(names(result)).toEqual(["Website Toko"]);
    // Owner tetap melihat semua.
    expect(names(await list.execute(owner))).toEqual([
      "Aplikasi Kasir",
      "Website Toko",
    ]);
  });

  it("project workspace lain tidak ikut", async () => {
    const { store } = setup();
    const other = store.addWorkspace("lain", "Owner");
    const result = await new ListProjects(store.projectRepository).execute(
      other,
    );
    expect(result.projects).toEqual([]);
  });
});

describe("CreateTask dengan project yang tidak terlihat", () => {
  it("ditolak seolah project tidak ada", async () => {
    const { store, owner, website, kasir, turnOffViewAll } = setup();
    turnOffViewAll();
    const member = store.addMember(owner.workspaceId, "member", "Member");
    const createTask = new CreateTask(
      store.projectRepository,
      store.taskRepository,
      store.activityLogger,
      directTx,
    );

    await expect(
      createTask.execute(member, { projectId: kasir.id, title: "Cek stok" }),
    ).rejects.toBeInstanceOf(NotFoundError);
    await expect(
      createTask.execute(member, { projectId: website.id, title: "Banner" }),
    ).resolves.toMatchObject({ projectId: website.id });
  });
});
