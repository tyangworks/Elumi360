import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getPublicProviderBySlug = vi.fn();
const getVerifiedAuthClaims = vi.fn();
const getPublicLocations = vi.fn();
const getPublicPrograms = vi.fn();
const getPublicSessions = vi.fn();
const getPublicOccurrences = vi.fn();
const getPublicOccurrenceInventory = vi.fn();
const hasCurrentProviderMembership = vi.fn();

vi.mock("next/navigation", () => ({ notFound: vi.fn() }));
vi.mock("@/components/shared/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("@/components/shared/status", () => ({
  ErrorState: () => <p>error</p>,
}));
vi.mock("@/lib/i18n/server", () => ({
  getRequestMessages: vi.fn(async () => ({
    locale: "en",
    messages: {
      providerBackToDirectory: "Back to provider directory",
      providerClaimAction: "Claim this provider",
      providerNotFound: "Provider not found.",
      pageLoadError: "We could not load this page.",
      providerLocations: "Locations",
      providerLocationsEmpty: "No public locations are listed yet.",
      providerLocationLoadError: "We could not load locations.",
      providerLocationSaved: "Saved.",
    },
  })),
}));
vi.mock("@/modules/providers/server", () => ({
  getPublicProviderBySlug,
}));
vi.mock("@/modules/auth/server", () => ({ getVerifiedAuthClaims }));
vi.mock("@/modules/locations/server", () => ({ getPublicLocations }));
vi.mock("@/modules/programs/server", () => ({ getPublicPrograms }));
vi.mock("@/modules/sessions/server", () => ({ getPublicSessions }));
vi.mock("@/modules/occurrences/server", () => ({ getPublicOccurrences }));
vi.mock("@/modules/inventory/server", () => ({ getPublicOccurrenceInventory }));
vi.mock("@/modules/providers/server/membership", () => ({
  hasCurrentProviderMembership,
}));
vi.mock("@/modules/families/server", () => ({
  getFamilyChildren: vi.fn(async () => ({ children: [], error: false })),
  isProviderFavorited: vi.fn(async () => false),
}));
vi.mock("@/modules/reviews/server", () => ({
  getPublicProviderReviews: vi.fn(async () => ({
    reviews: [],
    summary: { averageRating: null, reviewCount: 0 },
    error: false,
  })),
}));
vi.mock("@/modules/families/components/favorite-button", () => ({
  FavoriteButton: () => <button type="button">Save</button>,
}));
vi.mock("@/modules/enrollments/components/enroll-form", () => ({
  EnrollButtonForm: () => <button type="button">Enroll</button>,
}));
vi.mock("@/modules/reviews/components/review-form", () => ({
  ReviewForm: () => <form aria-label="Review form" />,
}));
vi.mock("@/modules/inquiries/components/inquiry-form", () => ({
  InquiryForm: () => <form aria-label="Inquiry form" />,
}));

describe("Provider detail claim CTA", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    vi.clearAllMocks();
    getPublicLocations.mockResolvedValue({ locations: [], error: false });
    getPublicPrograms.mockResolvedValue({ programs: [], error: false });
    getPublicSessions.mockResolvedValue({ sessions: [], error: false });
    getPublicOccurrences.mockResolvedValue({ occurrences: [], error: false });
    getPublicOccurrenceInventory.mockResolvedValue({
      inventory: [],
      error: false,
    });
    hasCurrentProviderMembership.mockResolvedValue(false);
    getPublicProviderBySlug.mockResolvedValue({
      status: "found",
      provider: {
        id: "123e4567-e89b-12d3-a456-426614174000",
        slug: "north-star",
        name: "North Star",
      },
    });
  });

  it("links a guest to the selected enrollment instead of creating a hold", async () => {
    getVerifiedAuthClaims.mockResolvedValue(null);
    getPublicOccurrenceInventory.mockResolvedValue({
      inventory: [
        {
          occurrence_id: "slot",
          status: "scheduled",
          starts_at: "2099-01-02T15:00:00Z",
          ends_at: "2099-01-02T16:00:00Z",
          timezone: "UTC",
          remaining_capacity: 3,
          capacity: 5,
        },
      ],
      error: false,
    });
    const { default: Page } = await import("./page");
    render(await Page({ params: Promise.resolve({ slug: "north-star" }) }));
    expect(screen.getByRole("link", { name: "Enroll" })).toHaveAttribute(
      "href",
      "/enroll/slot",
    );
  });

  it("redirects anonymous users to sign in with a safe return path", async () => {
    getVerifiedAuthClaims.mockResolvedValue(null);
    const { default: ProviderDetailPage } = await import("./page");
    render(
      await ProviderDetailPage({
        params: Promise.resolve({ slug: "north-star" }),
      }),
    );
    expect(
      screen.getByRole("link", { name: "Claim this provider" }),
    ).toHaveAttribute(
      "href",
      "/sign-in?next=%2Faccount%2Fprovider-claims%3Fprovider%3D123e4567-e89b-12d3-a456-426614174000",
    );
  });

  it("sends authenticated users to the protected claim form", async () => {
    getVerifiedAuthClaims.mockResolvedValue({ sub: "profile-1" });
    const { default: ProviderDetailPage } = await import("./page");
    render(
      await ProviderDetailPage({
        params: Promise.resolve({ slug: "north-star" }),
      }),
    );
    expect(
      screen.getByRole("link", { name: "Claim this provider" }),
    ).toHaveAttribute(
      "href",
      "/account/provider-claims?provider=123e4567-e89b-12d3-a456-426614174000",
    );
  });

  it("does not show a claim CTA to the current Provider member", async () => {
    getVerifiedAuthClaims.mockResolvedValue({ sub: "profile-1" });
    hasCurrentProviderMembership.mockResolvedValue(true);
    const { default: ProviderDetailPage } = await import("./page");
    render(
      await ProviderDetailPage({
        params: Promise.resolve({ slug: "north-star" }),
      }),
    );
    expect(
      screen.queryByRole("link", { name: "Claim this provider" }),
    ).not.toBeInTheDocument();
  });
});
