import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import HomePage from "@/app/page";

describe("home page", () => {
  it("renders the Elumi360 foundation content", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", { name: "Elumi360" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Development foundation ready."),
    ).toBeInTheDocument();
  });
});
