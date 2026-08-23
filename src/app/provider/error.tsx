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
          zh="无法加载您的服务机构工作区。"
        />
      }
      retryLabel={<LocaleText en="Try again" fr="Réessayer" zh="重试" />}
      onRetry={reset}
    />
  );
}
