"use client";

import { ErrorState, LocaleText } from "@/components/shared/status";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title={
        <LocaleText
          en="We could not load this page."
          fr="Nous n’avons pas pu charger cette page."
          zh="无法加载此页面。"
        />
      }
      retryLabel={<LocaleText en="Try again" fr="Réessayer" zh="重试" />}
      onRetry={reset}
    />
  );
}
