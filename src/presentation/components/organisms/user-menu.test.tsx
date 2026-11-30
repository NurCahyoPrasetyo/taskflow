import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Header } from "./header";
import { initialsOf, UserMenu } from "./user-menu";

const theme = vi.hoisted(() => ({ value: "system", setTheme: vi.fn() }));
vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: theme.value, setTheme: theme.setTheme }),
}));
const signOutAction = vi.hoisted(() => vi.fn());
vi.mock("@/presentation/actions/auth", () => ({ signOutAction }));

function openMenu() {
  const trigger = screen.getByRole("button", { name: "Menu akun" });
  fireEvent.keyDown(trigger, { key: "Enter" });
  return screen.getByRole("menu");
}

describe("UserMenu", () => {
  beforeEach(() => {
    theme.setTheme.mockClear();
    signOutAction.mockClear();
  });

  it("menampilkan inisial, nama, dan email", () => {
    render(<UserMenu name="Budi Santoso" email="budi@contoh.id" />);

    expect(screen.getByText("BS")).toBeInTheDocument();
    const menu = openMenu();
    expect(menu).toHaveTextContent("Budi Santoso");
    expect(menu).toHaveTextContent("budi@contoh.id");
  });

  it("mengganti tema terang/gelap/ikuti perangkat", () => {
    render(<UserMenu name="Budi" email="budi@contoh.id" />);
    openMenu();

    expect(
      screen.getByRole("menuitemradio", { name: "Ikuti perangkat" }),
    ).toHaveAttribute("aria-checked", "true");

    fireEvent.click(screen.getByRole("menuitemradio", { name: "Gelap" }));
    expect(theme.setTheme).toHaveBeenCalledWith("dark");
  });

  it("keluar memanggil aksi keluar", () => {
    render(<UserMenu name="Budi" email="budi@contoh.id" />);
    openMenu();

    fireEvent.click(screen.getByRole("menuitem", { name: "Keluar" }));
    expect(signOutAction).toHaveBeenCalledOnce();
  });
});

describe("Header", () => {
  it("menampilkan tempat avatar selama sesi dimuat", () => {
    render(<Header user={null} />);

    expect(
      screen.queryByRole("button", { name: "Menu akun" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "TaskFlow" })).toBeInTheDocument();
  });
});

describe("initialsOf", () => {
  it("mengambil huruf depan kata pertama dan terakhir", () => {
    expect(initialsOf("budi")).toBe("B");
    expect(initialsOf("  Siti Nur Aisyah ")).toBe("SA");
    expect(initialsOf("")).toBe("?");
  });
});
