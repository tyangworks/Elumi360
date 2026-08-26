import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const submitProviderClaim = vi.fn();

vi.mock("../actions", () => ({ submitProviderClaim }));

describe("ProviderClaimForm", () => {
  it("localizes a successful action outcome in French", async () => {
    submitProviderClaim.mockResolvedValue({
      status: "success",
      message: "Provider claim submitted.",
    });
    const { ProviderClaimForm } = await import("./claim-form");
    const { getMessages } = await import("@/lib/i18n/messages");
    render(
      <ProviderClaimForm
        messages={getMessages("fr")}
        providerId="123e4567-e89b-12d3-a456-426614174000"
      />,
    );
    fireEvent.change(
      screen.getByLabelText("Votre relation avec ce fournisseur"),
      {
        target: { value: "Gestionnaire" },
      },
    );
    fireEvent.change(
      screen.getByLabelText("Quel est votre lien avec ce fournisseur ?"),
      {
        target: { value: "Je gère ce fournisseur." },
      },
    );
    fireEvent.submit(
      screen
        .getByRole("button", { name: "Revendiquer ce fournisseur" })
        .closest("form")!,
    );
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Réclamation de fournisseur soumise.",
      ),
    );
  });
});
