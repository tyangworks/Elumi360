"use client";

import { ErrorState } from "@/components/shared/status";
import { getMessages } from "@/lib/i18n/messages";
import { localeFromUnknown, type Locale } from "@/lib/i18n/locales";
import { useSyncExternalStore } from "react";

function getBrowserLocale(): Locale {
  if (typeof document === "undefined") return "en";
  return localeFromUnknown(document.documentElement.lang);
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

export default function AdminError({ reset }: { reset: () => void }) {
  const locale = useSyncExternalStore(
    subscribeToDocumentLocale,
    getBrowserLocale,
    () => "en" as Locale,
  );
  const messages = getMessages(locale);
  return (
    <section
      className="mx-auto w-full max-w-3xl py-10"
      aria-labelledby="admin-error-title"
    >
      <ErrorState
        title={messages.adminOperationsError}
        messages={messages}
        onRetry={reset}
        retryLabel={messages.tryAgain}
      />
    </section>
  );
}
