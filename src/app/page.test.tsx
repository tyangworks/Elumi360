import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import HomePage from "@/app/page";

vi.mock("@/lib/i18n/server", () => ({
  getRequestMessages: vi.fn(async () => ({
    locale: "en",
    messages: {
      brand: "Elumi360",
      home: "Home",
      signIn: "Sign in",
      signUp: "Sign up",
      createAccount: "Create account",
      account: "Account",
      foundation: "Foundation",
      tagline: "Classes, camps and activities for families.",
      foundationReady: "Development foundation ready.",
      projectRunning: "Project foundation is running.",
      language: "Language",
      languageEnglish: "English",
      languageFrench: "Français",
      authIssue: "Authentication issue",
      returnToSignIn: "Return to sign in",
      checkEmail: "Check your email",
      checkEmailDescription:
        "Check your email to continue setting up your account.",
      yourAccount: "Your account",
      signedIn: "You are signed in.",
      editProfile: "Edit profile",
      signOut: "Sign out",
      profile: "Profile",
      profileDescription:
        "Manage the private display name used in your Elumi360 account.",
      backToAccount: "Back to account",
      email: "Email",
      password: "Password",
      confirmPassword: "Confirm password",
      needAccount: "Need an account?",
      alreadyAccount: "Already have an account?",
      createAccountAction: "Create account",
      saveProfile: "Save profile",
      saving: "Saving…",
      displayName: "Display name",
      displayNameHelp: "How Elumi360 can address you in the app.",
    },
  })),
}));

describe("home page", () => {
  it("renders the Elumi360 foundation content", async () => {
    render(await HomePage());

    expect(
      screen.getByRole("heading", { name: "Elumi360" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Development foundation ready."),
    ).toBeInTheDocument();
  });
});
