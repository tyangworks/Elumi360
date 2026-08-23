import { cleanup, render, screen } from "@testing-library/react";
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

    expect(screen.getByRole("link", { name: "Account" })).toHaveAttribute(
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
});
