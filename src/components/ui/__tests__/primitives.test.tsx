import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Badge } from "../badge";
import { Button } from "../button";
import { Card } from "../card";
import { Input } from "../input";
import { Label } from "../label";
import { Skeleton } from "../skeleton";

describe("shared UI primitives", () => {
  it("renders each Button variant and preserves native behavior", () => {
    render(
      <>
        <Button>Default</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <Button disabled>Disabled</Button>
      </>,
    );

    expect(screen.getByRole("button", { name: "Default" })).toHaveClass(
      "bg-accent",
    );
    expect(screen.getByRole("button", { name: "Outline" })).toHaveClass(
      "border-border",
    );
    expect(screen.getByRole("button", { name: "Ghost" })).toHaveClass(
      "hover:bg-surface-muted",
    );
    expect(screen.getByRole("button", { name: "Disabled" })).toBeDisabled();
  });

  it("keeps field association and native input semantics", () => {
    render(
      <>
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" required />
      </>,
    );

    expect(screen.getByLabelText("Email")).toHaveAttribute("type", "email");
    expect(screen.getByLabelText("Email")).toBeRequired();
  });

  it("renders display primitives with expected semantics", () => {
    render(
      <Card>
        <Badge>New</Badge>
        <Skeleton data-testid="skeleton" />
      </Card>,
    );

    expect(screen.getByText("New")).toBeInTheDocument();
    expect(screen.getByTestId("skeleton")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });
});
