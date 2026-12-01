import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { MemberDto, RoleOptionDto } from "@/application/dto/member";
import { MemberItem } from "./member-item";

const actions = vi.hoisted(() => ({
  changeMemberRoleAction: vi.fn(),
  setMemberStatusAction: vi.fn(),
}));
vi.mock("../../actions/member", () => actions);

const roleOptions: RoleOptionDto[] = [
  { id: "admin", name: "Admin", isOwner: false },
  { id: "member", name: "Member", isOwner: false },
];

const budi: MemberDto = {
  id: "m-budi",
  name: "Budi",
  email: "budi@contoh.id",
  roleId: "member",
  roleName: "Member",
  status: "active",
  joinedAt: new Date("2026-12-01"),
  isSelf: false,
  roleChangeBlocker: null,
  statusChangeBlocker: null,
};

describe("MemberItem", () => {
  it("ubah role lalu simpan memanggil action dengan role baru", async () => {
    actions.changeMemberRoleAction.mockResolvedValue({
      success: "Role disimpan.",
    });
    render(<MemberItem member={budi} roleOptions={roleOptions} canManage />);

    const save = screen.getByRole("button", { name: "Simpan role" });
    expect(save).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Role Budi"), {
      target: { value: "admin" },
    });
    fireEvent.click(save);

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Role disimpan."),
    );
    expect(actions.changeMemberRoleAction).toHaveBeenCalledWith(
      "m-budi",
      "admin",
    );
  });

  it("Owner terakhir: tombol terkunci dan alasannya ditampilkan", () => {
    render(
      <MemberItem
        member={{
          ...budi,
          roleId: "owner",
          roleName: "Owner",
          isSelf: true,
          roleChangeBlocker: "last_owner",
          statusChangeBlocker: "last_owner",
        }}
        roleOptions={[
          { id: "owner", name: "Owner", isOwner: true },
          ...roleOptions,
        ]}
        canManage
      />,
    );

    expect(screen.queryByLabelText("Role Budi")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Nonaktifkan Budi" }),
    ).toBeDisabled();
    expect(
      screen.getByText(/Workspace butuh minimal satu Owner/),
    ).toBeInTheDocument();
  });

  it("anggota nonaktif bisa diaktifkan lagi", async () => {
    actions.setMemberStatusAction.mockResolvedValue({
      success: "Anggota diaktifkan lagi.",
    });
    render(
      <MemberItem
        member={{ ...budi, status: "inactive" }}
        roleOptions={roleOptions}
        canManage
      />,
    );

    expect(screen.getByText("Nonaktif")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Aktifkan lagi Budi" }));
    await waitFor(() =>
      expect(actions.setMemberStatusAction).toHaveBeenCalledWith(
        "m-budi",
        "active",
      ),
    );
  });

  it("tanpa akses kelola hanya menampilkan data", () => {
    render(<MemberItem member={budi} roleOptions={[]} canManage={false} />);
    expect(screen.getByText("budi@contoh.id")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
