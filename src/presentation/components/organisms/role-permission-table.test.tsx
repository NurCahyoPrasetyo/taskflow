import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { RoleDto } from "@/application/dto/role";
import { PERMISSIONS } from "@/domain/value-objects/permission";
import { RolePermissionTable } from "./role-permission-table";

const save = vi.hoisted(() => vi.fn());
vi.mock("../../actions/role", () => ({ saveRolePermissionsAction: save }));

const roles: RoleDto[] = [
  {
    id: "owner",
    name: "Owner",
    permissions: [...PERMISSIONS],
    isSystem: true,
    memberCount: 1,
    isOwner: true,
  },
  {
    id: "member",
    name: "Member",
    permissions: ["project.view_all", "task.create", "task.update"],
    isSystem: true,
    memberCount: 2,
    isOwner: false,
  },
];

const box = (name: string) => screen.getByRole("checkbox", { name });

describe("RolePermissionTable", () => {
  it("kolom Owner selalu tercentang dan terkunci", () => {
    render(<RolePermissionTable roles={roles} canManage />);

    const owner = box("Hapus tugas milik orang lain untuk Owner");
    expect(owner).toBeChecked();
    expect(owner).toBeDisabled();
    expect(box("Lihat semua project untuk Member")).toBeEnabled();
    expect(screen.getByText("2 anggota")).toBeInTheDocument();
  });

  it("hanya role yang diubah yang dikirim saat disimpan", async () => {
    save.mockResolvedValue({ success: "Akses role disimpan." });
    render(<RolePermissionTable roles={roles} canManage />);
    const button = screen.getByRole("button", { name: "Simpan perubahan" });
    expect(button).toBeDisabled();

    fireEvent.click(box("Lihat semua project untuk Member"));
    expect(box("Lihat semua project untuk Member")).not.toBeChecked();
    fireEvent.click(button);

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Akses role disimpan.",
      ),
    );
    expect(save).toHaveBeenCalledWith([
      { roleId: "member", permissions: ["task.create", "task.update"] },
    ]);
    expect(button).toBeDisabled();
  });

  it("tanpa akses hanya menampilkan centang", () => {
    render(<RolePermissionTable roles={roles} canManage={false} />);

    expect(box("Lihat semua project untuk Member")).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "Simpan perubahan" }),
    ).not.toBeInTheDocument();
  });
});
