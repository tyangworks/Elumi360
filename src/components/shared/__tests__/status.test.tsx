import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EmptyState, ErrorState, LoadingState } from "../status";

describe("shared status patterns", () => {
  it("exposes accessible loading and error states", () => {
    render(
      <>
        <LoadingState label="Loading profile" />
        <ErrorState onRetry={() => undefined} />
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
});
