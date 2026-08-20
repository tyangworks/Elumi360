import Link from "next/link";

import { AppShell } from "@/components/shared/app-shell";
import { getRequestMessages } from "@/lib/i18n/server";

export default async function ProviderNotFound() {
  const { locale, messages } = await getRequestMessages();
  return (
    <AppShell locale={locale} messages={messages}>
      <section
        className="mx-auto w-full max-w-2xl space-y-4"
        aria-labelledby="not-found-title"
      >
        <h1 id="not-found-title" className="text-3xl font-bold">
          {messages.providerNotFound}
        </h1>
        <Link className="underline" href="/providers">
          {messages.providerBackToDirectory}
        </Link>
      </section>
    </AppShell>
  );
}
