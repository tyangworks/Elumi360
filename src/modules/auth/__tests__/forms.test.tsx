import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("../actions", () => ({
  signInWithEmailPassword: vi.fn(),
  signUpWithEmailPassword: vi.fn(),
  requestPasswordRecovery: vi.fn(),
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

  it("does not render an unavailable Google OAuth control", async () => {
    const { SignInForm } = await import("../components/sign-in-form");
    render(<SignInForm googleOAuthEnabled={false} />);
    expect(
      screen.queryByRole("button", { name: "Continue with Google" }),
    ).not.toBeInTheDocument();
  });

  it("renders localized recovery validation feedback", async () => {
    const { requestPasswordRecovery } = await import("../actions");
    vi.mocked(requestPasswordRecovery).mockResolvedValue({
      status: "error",
      fieldErrors: { email: ["Enter a valid email address."] },
    });
    const { RecoveryForm } = await import("../components/recovery-form");
    const { getMessages } = await import("@/lib/i18n/messages");
    render(<RecoveryForm messages={getMessages("zh")} />);
    fireEvent.change(screen.getByLabelText("电子邮件"), {
      target: { value: "bad" },
    });
    fireEvent.submit(
      screen.getByRole("button", { name: "发送恢复邮件" }).closest("form")!,
    );
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "请输入有效的电子邮件地址。",
      ),
    );
  });
});
