"use client";

import { ErrorState, LocaleText } from "@/components/shared/status";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <ErrorState
      title={
        <LocaleText
          en="We could not load discovery."
          fr="Nous n’avons pas pu charger la découverte."
          zh="无法加载发现页面。"
        />
      }
      retryLabel={<LocaleText en="Try again" fr="Réessayer" zh="重试" />}
      onRetry={reset}
    />
  );
}
