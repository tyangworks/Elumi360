import { WorkspaceSwitch } from "./workspace-switch";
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
      <aside className="dashboard-card p-4 lg:sticky lg:top-20">
        <p className="border-border mb-3 border-b pb-3 text-sm font-bold">
          {messages.providerPortal}
        </p>
        <div className="space-y-1">
          <Link
            className="text-foreground hover:bg-surface-muted block rounded-lg px-3 py-2 text-sm font-medium"
            href="/provider?provider=all"
          >
            {messages.providerPortalMyProviders}
          </Link>
          <Link
            aria-label={`${messages.providerNavigation}: ${messages.providerPortalCreate}`}
            className="text-foreground hover:bg-surface-muted block rounded-lg px-3 py-2 text-sm font-medium"
            href="/provider/create"
          >
            {messages.providerPortalCreate}
          </Link>
          <Link
            className="text-foreground hover:bg-surface-muted block rounded-lg px-3 py-2 text-sm font-medium"
            href="/provider/claims"
          >
            {messages.providerClaimAction}
          </Link>
          <Link
            className="text-foreground hover:bg-surface-muted block rounded-lg px-3 py-2 text-sm font-medium"
            href="/provider/claims#provider-claims-history-title"
          >
            {messages.providerWorkspaceClaims}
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
    <div className="bg-background flex min-h-screen flex-col">
      <header className="border-border bg-surface/95 sticky top-0 z-30 border-b backdrop-blur-md">
        <div className="mx-auto flex min-h-16 w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            className="text-foreground flex items-center gap-2.5 text-lg font-bold tracking-tight"
            href="/provider"
          >
            <span
              className="bg-accent grid h-8 w-8 shrink-0 place-items-center rounded-lg text-sm font-bold text-white"
              aria-hidden="true"
            >
              E
            </span>
            <span>
              Elumi360{" "}
              <span className="text-accent block text-xs font-bold tracking-wider sm:inline">
                Business
              </span>
            </span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              className="text-muted hover:bg-surface-muted hover:text-foreground hidden rounded-lg px-3 py-2 text-sm font-medium sm:inline-flex"
              href="/"
            >
              {locale === "zh" ? "浏览前台" : "View site"}
            </Link>
            <Link
              className="text-accent text-sm font-semibold"
              href="/provider/teaching"
            >
              {locale === "zh"
                ? "校区课表"
                : locale === "fr"
                  ? "Calendrier"
                  : "Campus schedule"}
            </Link>
            <WorkspaceSwitch locale={locale} current="business" />
            <LanguageSwitcher locale={locale} messages={messages} />
          </div>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:gap-8 lg:px-8 lg:py-8">
        {provider ? (
          <ProviderNavigation
            locale={locale}
            messages={messages}
            provider={provider}
          />
        ) : (
          <ProviderWorkspaceNavigation messages={messages} />
        )}
        <main className="min-w-0 flex-1 space-y-6">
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
