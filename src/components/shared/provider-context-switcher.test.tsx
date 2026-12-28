import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProviderContextSwitcher } from "./provider-context-switcher";

describe("ProviderContextSwitcher", () => {
  it("offers an account workspace and only the supplied managed Providers", () => {
    render(
      <ProviderContextSwitcher
        messages={
          {
            familyCenter: "Family center",
            providerWorkspaceChoose: "Choose a Provider workspace",
            providerWorkspaceAccountDescription: "Choose a managed Provider.",
            providerNavSelectProvider: "Provider workspace",
            providerWorkspaceAll: "All Providers",
            providerWorkspaceSwitch: "Open workspace",
          } as never
        }
        providers={[{ id: "managed-1", name: "Managed One" }]}
      />,
    );

    expect(
      screen.getByRole("option", { name: "All Providers" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Managed One" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "Pending Claim" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("combobox").closest("form")).toHaveAttribute(
      "action",
      "/provider",
    );
    expect(screen.getByRole("link", { name: "Family center" })).toHaveAttribute(
      "href",
      "/account",
    );
  });
});
