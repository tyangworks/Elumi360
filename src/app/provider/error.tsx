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
          en="We could not load your Provider workspace."
          fr="Nous n’avons pas pu charger votre espace fournisseur."
        />
      }
      retryLabel={<LocaleText en="Try again" fr="Réessayer" />}
      onRetry={reset}
    />
  );
}
