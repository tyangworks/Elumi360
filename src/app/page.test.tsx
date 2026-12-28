import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import HomePage from "@/app/page";
import { getDiscoveryResults } from "@/modules/discovery/server";
import { getPublicActivityCategories } from "@/modules/taxonomy/server";

vi.mock("@/modules/auth/server", () => ({
  getVerifiedAuthClaims: async () => null,
}));
vi.mock("@/lib/i18n/server", () => ({
  getRequestMessages: vi.fn(async () => ({
    locale: "en",
    messages: {
      brand: "Elumi360",
      home: "Home",
      familySignIn: "Family sign-in",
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
      languageChinese: "简体中文",
      languageFrench: "Français",
      homeEyebrow: "Local activities, made easier",
      homeTitle: "Find the right activity for your family.",
      homeDescription: "Discover active local providers.",
      homeExploreAction: "Explore providers",
      homeClaimDescription: "Are you a provider?",
      homeBrowseHint: "Try a search",
      homeFutureConcept: "Provider information today",
      providerFutureConcept: "Real Provider data.",
      discoverActivities: "Discover activities",
      discoverFooterFamilies: "For Families",
      forProviders: "For your business",
      providerClaimAction: "Claim this provider",
      providerDirectoryError: "We could not load the provider directory.",
      categoryError: "We could not load categories.",
      categoryEmpty: "No active categories are available yet.",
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

vi.mock("@/modules/discovery/server", () => ({
  getDiscoveryResults: vi.fn(async () => ({
    cards: [],
    filters: { categories: [], localities: [] },
    page: 1,
    hasNextPage: false,
    error: false,
  })),
  getDiscoveryPrograms: vi.fn(async () => ({ programs: [], error: false })),
}));

vi.mock("@/modules/taxonomy/server", () => ({
  getPublicActivityCategories: vi.fn(async () => ({
    records: [],
    error: false,
  })),
}));

describe("home page", () => {
  it("renders the public product entry point", async () => {
    render(await HomePage());

    expect(
      screen.getByRole("heading", {
        name: "Find the right activity for your family.",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Explore providers" }),
    ).toHaveAttribute("href", "/discover");
  });

  it("keeps discovery and category failures distinct from empty states", async () => {
    vi.mocked(getDiscoveryResults).mockResolvedValueOnce({
      cards: [],
      filters: { categories: [], localities: [] },
      page: 1,
      hasNextPage: false,
      error: true,
    });
    vi.mocked(getPublicActivityCategories).mockResolvedValueOnce({
      records: [],
      error: true,
    });

    render(await HomePage());

    expect(
      screen.getByText("We could not load categories."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("We could not load the provider directory.", {
        selector: '[role="alert"]',
      }),
    ).toBeInTheDocument();
  });
});
