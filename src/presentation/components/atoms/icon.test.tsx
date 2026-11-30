import { render, screen } from "@testing-library/react";
import { Sun } from "lucide-react";
import { describe, expect, it } from "vitest";
import { Icon } from "./icon";
import { Spinner } from "./spinner";

describe("Icon", () => {
  it("disembunyikan dari pembaca layar bila tanpa label", () => {
    const { container } = render(<Icon icon={Sun} />);

    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("dibaca sebagai gambar bila diberi label", () => {
    render(<Icon icon={Sun} label="Terang" />);

    expect(screen.getByRole("img", { name: "Terang" })).toBeInTheDocument();
  });
});

describe("Spinner", () => {
  it("mengumumkan status memuat", () => {
    render(<Spinner />);

    expect(screen.getByRole("status", { name: "Memuat" })).toBeInTheDocument();
  });
});
