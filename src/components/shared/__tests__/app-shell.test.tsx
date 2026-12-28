import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { AppShell } from "../app-shell";
import { getMessages } from "@/lib/i18n/messages";

describe("AppShell", () => {
  afterEach(cleanup);

  it("provides semantic landmarks and public navigation", () => {
    render(
      <AppShell>
        <h1>Content</h1>
      </AppShell>,
    );

    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Primary navigation" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("main")).toContainElement(
      screen.getByRole("heading", { name: "Content" }),
    );
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Create account" }),
    ).not.toBeInTheDocument();
  });

  it("changes navigation for authenticated areas", () => {
    render(
      <AppShell authenticated>
        <p>Account content</p>
      </AppShell>,
    );

    expect(screen.getByRole("link", { name: "Family center" })).toHaveAttribute(
      "href",
      "/account",
    );
    expect(
      screen.queryByRole("link", { name: "Create account" }),
    ).not.toBeInTheDocument();
  });

  it("consumes server-provided translated messages", () => {
    render(
      <AppShell locale="fr" messages={getMessages("fr")}>
        <p>Contenu</p>
      </AppShell>,
    );

    expect(
      screen.getByRole("link", { name: "Découvrir les activités" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("combobox")).toHaveValue("fr");
  });

  it("uses the Admin shell instead of public navigation", () => {
    render(
      <AppShell authenticated isAdmin locale="en" messages={getMessages("en")}>
        <h1>Admin content</h1>
      </AppShell>,
    );

    expect(
      screen.getByRole("navigation", { name: "Admin navigation" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Primary navigation" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View site" })).toHaveAttribute(
      "href",
      "/",
    );
    const overviewLinks = screen.getAllByRole("link", {
      name: "Operations workspace",
    });
    expect(overviewLinks).toHaveLength(2);
    expect(overviewLinks[1]).toHaveAttribute("href", "/admin");
    expect(overviewLinks[1]).toHaveAttribute("aria-current", "page");
  });

  it("keeps the Admin navigation usable as a mobile drawer", () => {
    render(
      <AppShell authenticated isAdmin locale="en" messages={getMessages("en")}>
        <h1>Admin content</h1>
      </AppShell>,
    );

    const menu = screen.getByRole("button", { name: "Open menu" });
    expect(menu).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(menu);
    expect(menu).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(screen.getByRole("link", { name: "Audit history" }));
    expect(menu).toHaveAttribute("aria-expanded", "false");
  });
});
