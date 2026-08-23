import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { getMessages } from "@/lib/i18n/messages";

import { PrimaryNavigation } from "../primary-navigation";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

describe("PrimaryNavigation", () => {
  it("closes the mobile menu after choosing a link", () => {
    render(
      <PrimaryNavigation
        authenticated={false}
        isAdmin={false}
        messages={getMessages("en")}
      />,
    );
    const toggle = screen.getByRole("button", { name: "Open menu" });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(screen.getByRole("link", { name: "Discover activities" }));
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("exposes Admin only for an authenticated Admin", () => {
    const { rerender } = render(
      <PrimaryNavigation authenticated isAdmin messages={getMessages("en")} />,
    );
    expect(
      screen.getByRole("link", { name: "Operations workspace" }),
    ).toBeInTheDocument();
    rerender(
      <PrimaryNavigation
        authenticated
        isAdmin={false}
        messages={getMessages("en")}
      />,
    );
    expect(
      screen.queryByRole("link", { name: "Operations workspace" }),
    ).not.toBeInTheDocument();
  });
});
