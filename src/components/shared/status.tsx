"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getMessages, type Messages } from "@/lib/i18n/messages";
import { localeFromUnknown, type Locale } from "@/lib/i18n/locales";
import { useSyncExternalStore, type ReactNode } from "react";

function getDocumentLocale(): Locale {
  return typeof document === "undefined"
    ? "en"
    : localeFromUnknown(document.documentElement.lang);
}

function subscribeToDocumentLocale(onChange: () => void): () => void {
  if (typeof document === "undefined") return () => undefined;
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"],
  });
  return () => observer.disconnect();
}

export function LocaleText({
  en,
  fr,
  zh,
}: {
  en: string;
  fr: string;
  zh: string;
}) {
  const locale = useSyncExternalStore(
    subscribeToDocumentLocale,
    getDocumentLocale,
    () => "en",
  );

  const copy = locale === "fr" ? fr : locale === "zh" ? zh : en;
  return <span lang={locale}>{copy}</span>;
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
