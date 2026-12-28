import { cleanup, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getVerifiedAuthClaims = vi.fn();
const getPublicProviders = vi.fn();
const getPublicProviderById = vi.fn();
const getCurrentProviderClaims = vi.fn();

vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/i18n/server", () => ({
  getRequestMessages: vi.fn(async () => ({
    locale: "en",
    messages: {
      providerClaimAction: "Claim",
      backToAccount: "Back to account",
      providerClaims: "Provider claims",
      providerClaimsDescription:
        "Submit a claim request for an active provider.",
      providerClaimUnavailable: "This Provider is unavailable for claims.",
      providerClaimsPending: "Pending provider claims",
      providerClaimPending: "Pending review",
      providerClaimsEmpty: "You have no pending provider claims.",
      providerClaimsLoadError: "We could not load your provider claims.",
    },
  })),
}));
vi.mock("@/modules/auth/server", () => ({ getVerifiedAuthClaims }));
vi.mock("@/modules/providers/server", () => ({
  getPublicProviders,
  getPublicProviderById,
}));
vi.mock("@/modules/providers/claim/server", () => ({
  getCurrentProviderClaims,
}));
vi.mock("@/modules/providers/claim/components/claim-form", () => ({
  ProviderClaimForm: () => <button type="button">Claim form</button>,
}));

describe("provider claims workspace", () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
    getVerifiedAuthClaims.mockResolvedValue({ sub: "profile-1" });
    getPublicProviderById.mockResolvedValue({ status: "not_found" });
  });

  it("renders the claimant's pending claims privately", async () => {
    getCurrentProviderClaims.mockResolvedValue({
      claims: [
        {
          id: "claim-1",
          provider_id: "123e4567-e89b-12d3-a456-426614174000",
          status: "pending",
        },
      ],
      error: false,
    });
    getPublicProviderById.mockResolvedValue({
      status: "found",
      provider: { slug: "north-star", name: "North Star" },
    });
    const { default: ProviderClaimsPage } =
      await import("@/app/provider/claims/page");
    render(await ProviderClaimsPage({ searchParams: Promise.resolve({}) }));
    expect(screen.getByText("North Star")).toBeInTheDocument();
    expect(screen.getByText("Pending review")).toBeInTheDocument();
  });

  it("keeps directory search and selection in the provider workspace", async () => {
    const { default: Page } = await import("@/app/provider/claims/page");
    getCurrentProviderClaims.mockResolvedValue({ claims: [], error: false });
    getPublicProviders.mockResolvedValue({
      providers: [{ id: "abc", name: "Bright Music" }],
      page: 1,
    });
    render(await Page({ searchParams: Promise.resolve({ q: " Bright " }) }));
    expect(getPublicProviders).toHaveBeenCalledWith("Bright", undefined);
    expect(screen.getByRole("link", { name: /Claim →/ })).toHaveAttribute(
      "href",
      "/provider/claims?provider=abc",
    );
  });
  it("renders empty and error list states", async () => {
    const { default: ProviderClaimsPage } =
      await import("@/app/provider/claims/page");
    getCurrentProviderClaims.mockResolvedValue({ claims: [], error: false });
    render(await ProviderClaimsPage({ searchParams: Promise.resolve({}) }));
    expect(
      screen.getByText("You have no pending provider claims."),
    ).toBeInTheDocument();

    getCurrentProviderClaims.mockResolvedValue({ claims: [], error: true });
    render(await ProviderClaimsPage({ searchParams: Promise.resolve({}) }));
    expect(
      screen.getByText("We could not load your provider claims."),
    ).toBeInTheDocument();
  });
});
