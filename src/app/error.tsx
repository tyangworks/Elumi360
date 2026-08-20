"use client";

import { ErrorState } from "@/components/shared/status";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorState title="We could not load this page." onRetry={reset} />;
}
