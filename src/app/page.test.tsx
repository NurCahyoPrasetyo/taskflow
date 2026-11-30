import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import packageJson from "../../package.json";
import Home from "./page";

describe("halaman awal", () => {
  it("menampilkan nama aplikasi dan versi", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", { level: 1, name: "TaskFlow" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(`Versi ${packageJson.version}`),
    ).toBeInTheDocument();
  });
});
