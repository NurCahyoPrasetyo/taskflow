import { describe, expect, it } from "vitest";
import {
  activitySummary,
  createActivityLog,
  diffChanges,
  isSensitiveField,
} from "./activity";

describe("diffChanges", () => {
  it("hanya berisi field yang berubah", () => {
    expect(
      diffChanges(
        { name: "Lama", code: "NUSA", color: null },
        { name: "Baru", code: "NUSA", color: null },
      ),
    ).toEqual({ name: { before: "Lama", after: "Baru" } });
  });

  it("data baru: nilai sebelum null", () => {
    expect(diffChanges({}, { title: "Tugas", dueDate: undefined })).toEqual({
      title: { before: null, after: "Tugas" },
    });
  });

  it("data dihapus: nilai sesudah null", () => {
    expect(diffChanges({ title: "Tugas" }, {})).toEqual({
      title: { before: "Tugas", after: null },
    });
  });

  it("tanggal dan array dibandingkan berdasarkan isi", () => {
    const date = new Date("2026-12-01T00:00:00Z");
    expect(
      diffChanges(
        { dueDate: date, labels: ["a", "b"] },
        { dueDate: new Date(date), labels: ["a", "b"] },
      ),
    ).toEqual({});
    expect(
      diffChanges(
        { dueDate: date, labels: ["a"] },
        { dueDate: new Date("2026-12-02T00:00:00Z"), labels: ["a", "c"] },
      ),
    ).toEqual({
      dueDate: {
        before: "2026-12-01T00:00:00.000Z",
        after: "2026-12-02T00:00:00.000Z",
      },
      labels: { before: ["a"], after: ["a", "c"] },
    });
  });

  it("tidak pernah memuat password atau token", () => {
    expect(
      diffChanges(
        {
          password: "lama",
          token_hash: "x",
          accessToken: "a",
          email: "a@x.id",
        },
        {
          password: "baru",
          token_hash: "y",
          accessToken: "b",
          email: "b@x.id",
        },
      ),
    ).toEqual({ email: { before: "a@x.id", after: "b@x.id" } });
  });

  it("mengenali nama field sensitif dalam berbagai penulisan", () => {
    for (const key of [
      "password",
      "tokenHash",
      "token_hash",
      "TOKEN",
      "secret",
    ]) {
      expect(isSensitiveField(key)).toBe(true);
    }
    expect(isSensitiveField("name")).toBe(false);
  });
});

describe("activitySummary", () => {
  const base = { actorName: "Cahyo", entityLabel: "Fix PDF spec" };

  it("kalimat dibuat per aksi", () => {
    expect(
      activitySummary({ ...base, entityType: "task", action: "created" }),
    ).toBe('Cahyo membuat tugas "Fix PDF spec"');
    expect(
      activitySummary({
        ...base,
        entityLabel: "PT Nusantara",
        entityType: "client",
        action: "created",
      }),
    ).toBe('Cahyo menambahkan client "PT Nusantara"');
    expect(
      activitySummary({ ...base, entityType: "project", action: "deleted" }),
    ).toBe('Cahyo menghapus project "Fix PDF spec"');
    expect(
      activitySummary({ ...base, entityType: "task", action: "restored" }),
    ).toBe('Cahyo memulihkan tugas "Fix PDF spec"');
    expect(
      activitySummary({ ...base, entityType: "task", action: "updated" }),
    ).toBe('Cahyo mengubah tugas "Fix PDF spec"');
  });

  it("pindah status memakai label status sehari-hari", () => {
    expect(
      activitySummary({
        ...base,
        entityType: "task",
        action: "status_changed",
        changes: { status: { before: "in_progress", after: "done" } },
      }),
    ).toBe('Cahyo memindahkan "Fix PDF spec" dari Dikerjakan ke Selesai');
  });

  it("ubah nama saja menyebut nama lama dan baru", () => {
    expect(
      activitySummary({
        actorName: "Sari",
        entityLabel: "Studio Baru",
        entityType: "workspace",
        action: "updated",
        changes: { name: { before: "Studio", after: "Studio Baru" } },
      }),
    ).toBe('Sari mengubah nama workspace dari "Studio" menjadi "Studio Baru"');
  });

  it("ubah akses role tanpa menyebut kode permission", () => {
    expect(
      activitySummary({
        actorName: "Sari",
        entityLabel: "Member",
        entityType: "role",
        action: "updated",
        changes: {
          permissions: {
            before: ["project.view_all", "task.create"],
            after: ["task.create"],
          },
        },
      }),
    ).toBe('Sari mengubah akses role "Member"');
    expect(
      activitySummary({
        actorName: "Sari",
        entityLabel: "Viewer",
        entityType: "role",
        action: "created",
      }),
    ).toBe('Sari membuat role "Viewer"');
  });

  it("masuk dan keluar", () => {
    const login = { ...base, entityType: "user" as const };
    expect(activitySummary({ ...login, action: "logged_in" })).toBe(
      "Cahyo masuk",
    );
    expect(activitySummary({ ...login, action: "logged_out" })).toBe(
      "Cahyo keluar",
    );
  });

  it("undangan dan anggota", () => {
    const sari = { actorName: "Sari" };
    expect(
      activitySummary({
        ...sari,
        entityType: "invitation",
        action: "created",
        entityLabel: "budi@contoh.id",
        changes: { role: { before: null, after: "Admin" } },
      }),
    ).toBe('Sari mengundang "budi@contoh.id" sebagai Admin');
    expect(
      activitySummary({
        ...sari,
        entityType: "invitation",
        action: "revoked",
        entityLabel: "budi@contoh.id",
      }),
    ).toBe('Sari membatalkan undangan "budi@contoh.id"');
    expect(
      activitySummary({
        actorName: "Budi",
        entityType: "member",
        action: "joined",
        entityLabel: "Budi",
        changes: { role: { before: null, after: "Admin" } },
      }),
    ).toBe("Budi bergabung ke workspace sebagai Admin");
    expect(
      activitySummary({
        ...sari,
        entityType: "member",
        action: "updated",
        entityLabel: "Budi",
        changes: { role: { before: "Admin", after: "Member" } },
      }),
    ).toBe('Sari mengubah role "Budi" dari Admin menjadi Member');
    expect(
      activitySummary({
        ...sari,
        entityType: "member",
        action: "deactivated",
        entityLabel: "Budi",
      }),
    ).toBe('Sari menonaktifkan anggota "Budi"');
    expect(
      activitySummary({
        ...sari,
        entityType: "member",
        action: "activated",
        entityLabel: "Budi",
      }),
    ).toBe('Sari mengaktifkan lagi anggota "Budi"');
  });

  it("arsip dan anggota project", () => {
    const project = {
      actorName: "Sari",
      entityType: "project" as const,
      entityLabel: "Website Toko",
    };
    expect(activitySummary({ ...project, action: "archived" })).toBe(
      'Sari mengarsipkan project "Website Toko"',
    );
    expect(activitySummary({ ...project, action: "activated" })).toBe(
      'Sari mengaktifkan lagi project "Website Toko"',
    );
    expect(
      activitySummary({
        ...project,
        action: "member_added",
        changes: { member: { before: null, after: "Budi" } },
      }),
    ).toBe('Sari menambahkan Budi ke project "Website Toko"');
    expect(
      activitySummary({
        ...project,
        action: "member_removed",
        changes: { member: { before: "Budi", after: null } },
      }),
    ).toBe('Sari mengeluarkan Budi dari project "Website Toko"');
  });

  it("tanpa pelaku ditulis sebagai Sistem", () => {
    expect(
      activitySummary({
        actorName: null,
        entityLabel: "Web",
        entityType: "project",
        action: "created",
      }),
    ).toBe('Sistem membuat project "Web"');
  });
});

describe("createActivityLog", () => {
  const actor = { workspaceId: "ws-1", user: { id: "user-1", name: "Sari" } };

  it("menyusun baris log dengan summary dan membuang field sensitif", () => {
    expect(
      createActivityLog(actor, {
        entityType: "client",
        entityId: "client-1",
        action: "updated",
        entityLabel: "Nusantara",
        changes: {
          token: { before: "a", after: "b" },
          name: { before: "Nusa", after: "Nusantara" },
        },
      }),
    ).toEqual({
      workspaceId: "ws-1",
      actorId: "user-1",
      entityType: "client",
      entityId: "client-1",
      action: "updated",
      summary: 'Sari mengubah nama client dari "Nusa" menjadi "Nusantara"',
      changes: { name: { before: "Nusa", after: "Nusantara" } },
    });
  });

  it("changes kosong disimpan sebagai null", () => {
    expect(
      createActivityLog(actor, {
        entityType: "user",
        entityId: "user-1",
        action: "logged_in",
        entityLabel: "Sari",
        changes: {},
      }).changes,
    ).toBeNull();
  });
});
