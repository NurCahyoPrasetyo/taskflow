import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OnboardingSteps } from "./onboarding-steps";

describe("OnboardingSteps", () => {
  it("menandai langkah yang sedang dikerjakan", () => {
    render(<OnboardingSteps current={2} />);

    expect(
      screen.getByRole("list", { name: "Langkah 2 dari 3" }),
    ).toBeInTheDocument();
    const steps = screen.getAllByRole("listitem");
    expect(steps.map((step) => step.textContent)).toEqual([
      "Workspace",
      "2Client pertama",
      "3Project & tugas",
    ]);
    expect(steps[1]).toHaveAttribute("aria-current", "step");
    expect(steps[0]).not.toHaveAttribute("aria-current");
  });
});
