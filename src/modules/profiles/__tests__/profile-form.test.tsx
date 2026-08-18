import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../actions", () => ({
  updateCurrentProfile: vi.fn(),
}));

import { ProfileForm } from "../components/profile-form";

describe("ProfileForm", () => {
  it("renders an accessible optional display name and read-only email context", () => {
    render(
      <ProfileForm email="user@example.com" initialDisplayName="Elumi 用户" />,
    );

    expect(screen.getByLabelText("Display name")).toHaveValue("Elumi 用户");
    expect(screen.getByText("user@example.com")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save profile" })).toBeEnabled();
  });
});
