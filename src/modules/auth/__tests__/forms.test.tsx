import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("../actions", () => ({
  signInWithEmailPassword: vi.fn(),
  signUpWithEmailPassword: vi.fn(),
}));

describe("auth form semantics", () => {
  it("preserves sign-up credential semantics", async () => {
    const { SignUpForm } = await import("../components/sign-up-form");
    render(<SignUpForm next="/account" />);

    expect(screen.getByLabelText("Email")).not.toBeDisabled();
    expect(screen.getByLabelText("Email")).toHaveAttribute(
      "autocomplete",
      "username",
    );
    expect(screen.getByLabelText("Password", { exact: true })).toHaveAttribute(
      "autocomplete",
      "new-password",
    );
    expect(screen.getByDisplayValue("/account")).toHaveAttribute(
      "name",
      "next",
    );
  });

  it("preserves sign-in credential semantics", async () => {
    const { SignInForm } = await import("../components/sign-in-form");
    const { container } = render(<SignInForm />);

    const emailInput = container.querySelector("#sign-in-email");
    const passwordInput = container.querySelector("#sign-in-password");
    expect(emailInput).not.toBeDisabled();
    expect(emailInput).toHaveAttribute("autocomplete", "username");
    expect(passwordInput).toHaveAttribute("autocomplete", "current-password");
  });
});
