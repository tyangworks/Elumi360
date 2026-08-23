"use client";

import { ErrorState, LocaleText } from "@/components/shared/status";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <ErrorState
      title={
        <LocaleText
          en="We could not load categories."
          fr="Nous n’avons pas pu charger les catégories."
          zh="无法加载分类。"
        />
      }
      retryLabel={<LocaleText en="Try again" fr="Réessayer" zh="重试" />}
      onRetry={reset}
    />
  );
}
