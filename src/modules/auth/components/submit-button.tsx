"use client";

import { Button } from "@/components/ui/button";

export function SubmitButton({
  children,
  pending,
}: {
  children: string;
  pending: boolean;
}) {
  return (
    <Button disabled={pending} type="submit">
      {pending ? "Working…" : children}
    </Button>
  );
}
