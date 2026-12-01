import { describe, expect, it } from "vitest";
import type { UserPreferenceRepository } from "@/domain/repositories/user-preference-repository";
import type { UserContext } from "../../context/request-context";
import type { TransactionRunner } from "../../ports/transaction-runner";
import { GetWhatsNewStatus } from "./get-whats-new-status";
import { MarkWhatsNewSeen } from "./mark-whats-new-seen";

class FakePreferences implements UserPreferenceRepository {
  saved: Array<{ userId: string; version: string }> = [];
  constructor(private readonly lastSeen = new Map<string, string>()) {}

  async findLastSeenVersion(userId: string) {
    return this.lastSeen.get(userId) ?? null;
  }

  async saveLastSeenVersion(userId: string, version: string) {
    this.saved.push({ userId, version });
    this.lastSeen.set(userId, version);
  }

  async findDefaultWorkspaceId() {
    return null;
  }

  async saveDefaultWorkspaceId() {}
}

const directTx: TransactionRunner = { run: (work) => work() };

const ctx: UserContext = {
  user: { id: "user-1", name: "Sari", email: "sari@contoh.id" },
  session: { id: "session-1", expiresAt: new Date("2026-12-30") },
};

describe("GetWhatsNewStatus", () => {
  it("menampilkan badge untuk user yang belum pernah membuka", async () => {
    const status = await new GetWhatsNewStatus(new FakePreferences()).execute(
      ctx,
      { latestVersion: "0.5.0" },
    );
    expect(status).toEqual({ hasUnseen: true });
  });

  it("tidak menampilkan badge bila versi terbaru sudah dibaca", async () => {
    const preferences = new FakePreferences(new Map([["user-1", "0.5.0"]]));
    const status = await new GetWhatsNewStatus(preferences).execute(ctx, {
      latestVersion: "0.5.0",
    });
    expect(status).toEqual({ hasUnseen: false });
  });

  it("menolak versi yang tidak valid", async () => {
    await expect(
      new GetWhatsNewStatus(new FakePreferences()).execute(ctx, {
        latestVersion: "terbaru",
      }),
    ).rejects.toThrow();
  });
});

describe("MarkWhatsNewSeen", () => {
  it("menyimpan versi terbaru untuk user yang sedang login", async () => {
    const preferences = new FakePreferences(new Map([["user-1", "0.4.0"]]));
    const result = await new MarkWhatsNewSeen(preferences, directTx).execute(
      ctx,
      { latestVersion: "0.5.0" },
    );

    expect(result).toEqual({ changed: true });
    expect(preferences.saved).toEqual([{ userId: "user-1", version: "0.5.0" }]);
  });

  it("tidak menulis ulang bila sudah dibaca dan tidak menurunkan versi", async () => {
    const preferences = new FakePreferences(new Map([["user-1", "0.6.0"]]));
    const mark = new MarkWhatsNewSeen(preferences, directTx);

    expect(await mark.execute(ctx, { latestVersion: "0.6.0" })).toEqual({
      changed: false,
    });
    expect(await mark.execute(ctx, { latestVersion: "0.5.0" })).toEqual({
      changed: false,
    });
    expect(preferences.saved).toEqual([]);
  });
});
