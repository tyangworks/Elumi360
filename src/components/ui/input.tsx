import type { InputHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "border-border bg-surface placeholder:text-muted min-h-10 w-full rounded-md border px-3 py-2 text-base",
        className,
      )}
      {...props}
    />
  );
}
