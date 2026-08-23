import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EmptyState, ErrorState, LoadingState, LocaleText } from "../status";

describe("shared status patterns", () => {
  it("exposes accessible loading and error states", () => {
    render(
      <>
        <LoadingState label="Loading profile" />
        <ErrorState
          onRetry={() => undefined}
          title={
            <LocaleText
              en="Something went wrong."
              fr="Échec."
              zh="出现问题。"
            />
          }
          retryLabel={<LocaleText en="Try again" fr="Réessayer" zh="重试" />}
        />
      </>,
    );

    expect(screen.getByLabelText("Loading profile")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Try again" }),
    ).toBeInTheDocument();
  });

  it("renders an empty state with its description", () => {
    render(<EmptyState title="No results" description="Try another search." />);
    expect(
      screen.getByRole("heading", { name: "No results" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Try another search.")).toBeInTheDocument();
  });

  it("provides only Chinese copy for client error boundaries", async () => {
    document.documentElement.lang = "zh";
    render(
      <ErrorState
        title={<LocaleText en="Could not load" fr="Échec" zh="无法加载" />}
        retryLabel={<LocaleText en="Try again" fr="Réessayer" zh="重试" />}
        onRetry={() => undefined}
      />,
    );

    const alert = screen.getAllByRole("alert").at(-1);
    expect(alert).toBeDefined();
    await waitFor(() => {
      expect(alert).toHaveTextContent("无法加载");
      expect(alert).toHaveTextContent("重试");
      expect(alert).not.toHaveTextContent("Échec");
      expect(alert).not.toHaveTextContent("Could not load");
    });
    document.documentElement.lang = "";
  });

  it("keeps English error-boundary copy isolated", async () => {
    document.documentElement.lang = "en";
    render(
      <ErrorState
        title={<LocaleText en="Could not load" fr="Échec" zh="无法加载" />}
        retryLabel={<LocaleText en="Try again" fr="Réessayer" zh="重试" />}
        onRetry={() => undefined}
      />,
    );

    const alert = screen.getAllByRole("alert").at(-1);
    expect(alert).toBeDefined();
    await waitFor(() => {
      expect(alert).toHaveTextContent("Could not load");
      expect(alert).toHaveTextContent("Try again");
      expect(alert).not.toHaveTextContent("Échec");
      expect(alert).not.toHaveTextContent("无法加载");
    });
    document.documentElement.lang = "";
  });
});
