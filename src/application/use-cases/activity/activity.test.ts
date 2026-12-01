import { describe, expect, it } from "vitest";
import type { RequestContext } from "../../context/request-context";
import { ACTIVITY_PAGE_SIZE } from "../../dto/activity";
import { InMemoryStore } from "../../testing/in-memory-repositories";
import { GetEntityHistory } from "./get-entity-history";
import { ListActivity } from "./list-activity";

const list = (store: InMemoryStore) =>
  new ListActivity(store.activityLogRepository, store.memberRepository);

/** Workspace Owner + satu Member di workspace yang sama. */
function workspaceWithMember(store: InMemoryStore) {
  const owner = store.addWorkspace("owner", "Owner");
  const role = store.roles.find((r) => r.workspaceId === owner.workspaceId)!;
  store.members.push({
    id: store.nextId(),
    workspaceId: owner.workspaceId,
    userId: "member",
    roleId: role.id,
    status: "active",
  });
  const member: RequestContext = {
    ...owner,
    user: { id: "member", name: "User member", email: "member@contoh.id" },
    permissions: ["task.create"],
    can: (permission) => permission === "task.create",
  };
  return { owner, member };
}

async function log(
  store: InMemoryStore,
  ctx: RequestContext,
  entityId: string,
  at: string,
  action: "created" | "updated" = "created",
) {
  store.now = () => new Date(at);
  await store.activityLogger.log(ctx, {
    entityType: "task",
    entityId,
    action,
    entityLabel: entityId,
  });
}

describe("ListActivity", () => {
  it("terbaru di atas, hanya dari workspace konteks", async () => {
    const store = new InMemoryStore();
    const { owner } = workspaceWithMember(store);
    const other = store.addWorkspace("orang-lain", "Owner");
    await log(store, owner, "a", "2026-12-01T01:00:00Z");
    await log(store, other, "rahasia", "2026-12-01T02:00:00Z");
    await log(store, owner, "b", "2026-12-01T03:00:00Z");

    const result = await list(store).execute(owner, {});

    expect(result.items.map((item) => item.entityId)).toEqual(["b", "a"]);
    expect(result.items[0]).toMatchObject({
      summary: 'User owner membuat tugas "b"',
      actorName: "User owner",
      createdAt: "2026-12-01T03:00:00.000Z",
    });
    expect(result.canViewAll).toBe(true);
    expect(result.members.map((m) => m.userId)).toEqual(["member", "owner"]);
  });

  it("Member tanpa activity.view_all hanya melihat aktivitasnya sendiri", async () => {
    const store = new InMemoryStore();
    const { owner, member } = workspaceWithMember(store);
    await log(store, owner, "punya-owner", "2026-12-01T01:00:00Z");
    await log(store, member, "punya-member", "2026-12-01T02:00:00Z");

    const result = await list(store).execute(member, { actorId: "owner" });

    expect(result.items.map((item) => item.entityId)).toEqual(["punya-member"]);
    expect(result.filter.actorId).toBe("member");
    expect(result.canViewAll).toBe(false);
    expect(result.members).toEqual([]);
  });

  it("filter anggota, jenis data, dan aksi", async () => {
    const store = new InMemoryStore();
    const { owner, member } = workspaceWithMember(store);
    await log(store, owner, "a", "2026-12-01T01:00:00Z");
    await log(store, member, "b", "2026-12-01T02:00:00Z", "updated");
    await log(store, owner, "c", "2026-12-01T03:00:00Z", "updated");

    const byActor = await list(store).execute(owner, { actorId: "member" });
    expect(byActor.items.map((item) => item.entityId)).toEqual(["b"]);

    const byAction = await list(store).execute(owner, { action: "updated" });
    expect(byAction.items.map((item) => item.entityId)).toEqual(["c", "b"]);

    const byType = await list(store).execute(owner, { entityType: "client" });
    expect(byType.items).toEqual([]);
  });

  it("rentang tanggal dibaca sebagai hari di Jakarta, tanggal akhir ikut", async () => {
    const store = new InMemoryStore();
    const { owner } = workspaceWithMember(store);
    // 30 Nov 23.30 WIB, 1 Des 00.30 WIB, 1 Des 23.30 WIB, 2 Des 00.30 WIB.
    await log(store, owner, "30-nov", "2026-11-30T16:30:00Z");
    await log(store, owner, "1-des-pagi", "2026-11-30T17:30:00Z");
    await log(store, owner, "1-des-malam", "2026-12-01T16:30:00Z");
    await log(store, owner, "2-des", "2026-12-01T17:30:00Z");

    const result = await list(store).execute(owner, {
      from: "2026-12-01",
      to: "2026-12-01",
    });

    expect(result.items.map((item) => item.entityId)).toEqual([
      "1-des-malam",
      "1-des-pagi",
    ]);
  });

  it("nilai filter yang rusak di URL diabaikan", async () => {
    const store = new InMemoryStore();
    const { owner } = workspaceWithMember(store);
    await log(store, owner, "a", "2026-12-01T01:00:00Z");

    const result = await list(store).execute(owner, {
      entityType: "rahasia",
      action: "",
      from: "kemarin",
      page: "abc",
    } as never);

    expect(result.items).toHaveLength(1);
    expect(result.page).toBe(1);
    expect(result.filter).toMatchObject({
      entityType: undefined,
      action: undefined,
      from: undefined,
    });
  });

  it("pagination per halaman", async () => {
    const store = new InMemoryStore();
    const { owner } = workspaceWithMember(store);
    for (let i = 0; i < ACTIVITY_PAGE_SIZE + 2; i++) {
      await log(store, owner, `t-${i}`, "2026-12-01T01:00:00Z");
    }

    const first = await list(store).execute(owner, { page: 1 });
    const second = await list(store).execute(owner, { page: "2" });

    expect(first.items).toHaveLength(ACTIVITY_PAGE_SIZE);
    expect(first.hasNextPage).toBe(true);
    expect(second.items.map((item) => item.entityId)).toEqual(["t-1", "t-0"]);
    expect(second.hasNextPage).toBe(false);
  });
});

describe("GetEntityHistory", () => {
  it("riwayat satu data, terbaru di atas", async () => {
    const store = new InMemoryStore();
    const { owner, member } = workspaceWithMember(store);
    await log(store, owner, "a", "2026-12-01T01:00:00Z");
    await log(store, member, "a", "2026-12-01T02:00:00Z", "updated");
    await log(store, owner, "b", "2026-12-01T03:00:00Z");

    const history = new GetEntityHistory(store.activityLogRepository);

    expect(
      (await history.execute(owner, { entityType: "task", entityId: "a" })).map(
        (item) => item.action,
      ),
    ).toEqual(["updated", "created"]);
    expect(
      (
        await history.execute(member, { entityType: "task", entityId: "a" })
      ).map((item) => item.actorName),
    ).toEqual(["User member"]);
  });
});
