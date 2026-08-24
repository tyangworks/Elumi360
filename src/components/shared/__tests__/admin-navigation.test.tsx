import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getMessages } from "@/lib/i18n/messages";

import { AdminNavigation } from "../admin-navigation";

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/operations",
}));

describe("AdminNavigation", () => {
  beforeEach(() => {
    cleanup();
    window.history.replaceState({}, "", "/");
  });

  afterEach(() => {
    cleanup();
  });

  it("marks only Operations active on the default operations surface", () => {
    render(<AdminNavigation messages={getMessages("en")} />);

    expect(
      screen.getByRole("link", { name: "Admin operations" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      screen.getByRole("link", { name: "Pending Provider claims" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("marks only Claims active when the operations surface hash is selected", async () => {
    render(<AdminNavigation messages={getMessages("en")} />);

    window.location.hash = "#claims";
    fireEvent(window, new HashChangeEvent("hashchange"));

    await waitFor(() => {
      expect(
        screen
          .getAllByRole("link", { name: "Pending Provider claims" })
          .some((link) => link.getAttribute("aria-current") === "page"),
      ).toBe(true);
    });
    expect(
      screen
        .getAllByRole("link", { name: "Admin operations" })
        .some((link) => link.getAttribute("aria-current") === "page"),
    ).toBe(false);
  });
});
