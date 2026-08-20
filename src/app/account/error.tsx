"use client";

import { ErrorState } from "@/components/shared/status";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto w-full max-w-2xl">
      <ErrorState title="We could not load your account." onRetry={reset} />
    </div>
  );
}
