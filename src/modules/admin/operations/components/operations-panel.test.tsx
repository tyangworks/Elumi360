import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const publishProviderImportRecord = vi.fn();
const reviewProviderClaimRequest = vi.fn();

vi.mock("../actions", () => ({
  publishProviderImportRecord,
  reviewProviderClaimRequest,
}));

describe("OperationsPanel", () => {
  it("renders pending operations and sends the selected decision", async () => {
    reviewProviderClaimRequest.mockResolvedValue({
      status: "success",
      message: "Admin operation completed.",
    });
    const { OperationsPanel } = await import("./operations-panel");
    render(
      <OperationsPanel
        claims={[
          {
            id: "123e4567-e89b-12d3-a456-426614174000",
            provider_id: "223e4567-e89b-12d3-a456-426614174000",
            claimant_profile_id: "323e4567-e89b-12d3-a456-426614174000",
            status: "pending",
            created_at: "2026-08-20T00:00:00Z",
            evidence: [],
            provider: {
              id: "223e4567-e89b-12d3-a456-426614174000",
              slug: "north-star",
              name: "North Star",
              status: "active",
            },
          },
        ]}
        imports={[
          {
            id: "423e4567-e89b-12d3-a456-426614174000",
            batch_id: "523e4567-e89b-12d3-a456-426614174000",
            source_key: "catalog",
            source_run_id: "run-1",
            source_record_id: "source-1",
            normalized_slug: "north-star",
            normalized_name: "North Star",
            status: "pending",
            provider_id: "223e4567-e89b-12d3-a456-426614174000",
            source_url: "",
            created_at: "2026-08-20T00:00:00Z",
            provider: null,
          },
        ]}
      />,
    );
    expect(screen.getAllByText("North Star").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Approve claim" }));
    await waitFor(() =>
      expect(reviewProviderClaimRequest).toHaveBeenCalledWith(
        "123e4567-e89b-12d3-a456-426614174000",
        "approve",
        undefined,
      ),
    );
  });
});
