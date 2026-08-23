"use client";

import { ErrorState, LocaleText } from "@/components/shared/status";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto w-full max-w-2xl">
      <ErrorState
        title={
          <LocaleText
            en="We could not load your account."
            fr="Nous n’avons pas pu charger votre compte."
            zh="无法加载您的账户。"
          />
        }
        retryLabel={<LocaleText en="Try again" fr="Réessayer" zh="重试" />}
        onRetry={reset}
      />
    </div>
  );
}
