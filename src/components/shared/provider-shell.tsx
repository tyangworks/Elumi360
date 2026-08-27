import Link from "next/link";
import type { ReactNode } from "react";

import { LanguageSwitcher } from "./language-switcher";
import { ProviderNavigation } from "./provider-navigation";
import { ProviderContextSwitcher } from "./provider-context-switcher";
import type { Messages } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/locales";

function ProviderWorkspaceNavigation({ messages }: { messages: Messages }) {
  return (
    <nav
      aria-label={messages.providerNavigation}
      className="w-full lg:w-64 lg:shrink-0"
    >
      <aside className="border-border bg-surface rounded-xl border p-4 shadow-sm lg:sticky lg:top-24">
        <p className="mb-4 font-semibold">{messages.providerPortal}</p>
        <div className="space-y-1">
          <Link
            className="block rounded-md px-3 py-2 text-sm font-semibold"
            href="/provider?provider=all"
          >
            {messages.providerPortalMyProviders}
          </Link>
          <Link
            aria-label={`${messages.providerNavigation}: ${messages.providerPortalCreate}`}
            className="block rounded-md px-3 py-2 text-sm font-semibold"
            href="/provider/create"
          >
            {messages.providerPortalCreate}
          </Link>
          <Link
            className="block rounded-md px-3 py-2 text-sm font-semibold"
            href="/claim"
          >
            {messages.providerClaimAction}
          </Link>
          <Link
            className="block rounded-md px-3 py-2 text-sm font-semibold"
            href="/account/provider-claims"
          >
            {messages.providerWorkspaceClaims}
          </Link>
          <Link
            className="block rounded-md px-3 py-2 text-sm font-semibold"
            href="/account"
          >
            {messages.account}
          </Link>
        </div>
      </aside>
    </nav>
  );
}

export function ProviderShell({
  children,
  locale,
  messages,
  provider,
  providers,
}: {
  children: ReactNode;
  locale: Locale;
  messages: Messages;
  provider?: { id: string; name: string; slug: string; status: string };
  providers?: readonly { id: string; name: string }[];
}) {
  return (
    <div className="bg-surface-muted flex min-h-screen flex-col">
      <header className="border-border bg-surface sticky top-0 z-20 border-b">
        <div className="mx-auto flex min-h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link className="text-foreground text-lg font-bold" href="/provider">
            {messages.providerPortal}
          </Link>
          <div className="flex items-center gap-2">
            <Link
              className="text-muted rounded-md px-3 py-2 text-sm underline"
              href="/account"
            >
              {messages.account}
            </Link>
            <LanguageSwitcher locale={locale} messages={messages} />
          </div>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:gap-8 lg:py-8">
        {provider ? (
          <ProviderNavigation messages={messages} provider={provider} />
        ) : (
          <ProviderWorkspaceNavigation messages={messages} />
        )}
        <main className="min-w-0 flex-1 space-y-8">
          {providers ? (
            <ProviderContextSwitcher
              messages={messages}
              providers={providers}
              selectedProviderId={provider?.id}
            />
          ) : null}
          {children}
        </main>
      </div>
    </div>
  );
}
