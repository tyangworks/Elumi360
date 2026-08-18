import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SubmitButton } from "../components/submit-button";

describe("SubmitButton", () => {
  it("communicates pending state and disables submission", () => {
    render(<SubmitButton pending>Create account</SubmitButton>);

    expect(screen.getByRole("button")).toBeDisabled();
    expect(screen.getByRole("button")).toHaveTextContent("Working…");
  });
});
