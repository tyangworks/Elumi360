import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getMessages, type Messages } from "@/lib/i18n/messages";
import type { ReactNode } from "react";

export function LocaleText({ en, fr }: { en: string; fr: string }) {
  return (
    <>
      <span className="locale-en" lang="en">
        {en}
      </span>
      <span className="locale-fr" lang="fr">
        {fr}
      </span>
    </>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Card className="text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="text-muted mt-2">{description}</p>
    </Card>
  );
}

export function ErrorState({
  title = "Something went wrong.",
  onRetry,
  messages,
  retryLabel,
}: {
  title?: ReactNode;
  onRetry?: () => void;
  messages?: Messages;
  retryLabel?: ReactNode;
}) {
  const copy = messages ?? getMessages("en");
  return (
    <Card role="alert" className="text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      {onRetry ? (
        <Button className="mt-4" onClick={onRetry}>
          {retryLabel ?? copy.tryAgain}
        </Button>
      ) : null}
    </Card>
  );
}

export function LoadingState({
  label,
  messages,
}: {
  label?: string;
  messages?: Messages;
}) {
  const copy = messages ?? getMessages("en");
  return (
    <div
      aria-busy="true"
      aria-label={label ?? copy.loadingPage}
      className="space-y-3"
    >
      <div className="bg-surface-muted h-8 w-2/3 animate-pulse rounded" />
      <div className="bg-surface-muted h-4 w-full animate-pulse rounded" />
      <div className="bg-surface-muted h-4 w-5/6 animate-pulse rounded" />
    </div>
  );
}
