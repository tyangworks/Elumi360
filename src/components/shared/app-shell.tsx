import Link from "next/link";
import type { ReactNode } from "react";

import { getMessages, type Messages } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/locales";

import { LanguageSwitcher } from "./language-switcher";

function Header({
  authenticated,
  locale,
  messages,
}: {
  authenticated: boolean;
  locale: Locale;
  messages: Messages;
}) {
  return (
    <header className="border-border bg-surface border-b">
      <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link className="text-lg font-bold tracking-tight" href="/">
          {messages.brand}
        </Link>
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1"
        >
          <Link
            className="hover:bg-surface-muted rounded-md px-3 py-2 text-sm font-medium"
            href="/"
          >
            {messages.home}
          </Link>
          <Link
            className="hover:bg-surface-muted hidden rounded-md px-3 py-2 text-sm font-medium sm:inline-flex"
            href="/providers"
          >
            {messages.providers}
          </Link>
          {authenticated ? (
            <Link
              className="hover:bg-surface-muted rounded-md px-3 py-2 text-sm font-medium"
              href="/account"
            >
              {messages.account}
            </Link>
          ) : (
            <>
              <Link
                className="hover:bg-surface-muted rounded-md px-3 py-2 text-sm font-medium"
                href="/sign-in"
              >
                {messages.signIn}
              </Link>
              <Link
                className="border-border bg-surface hover:bg-surface-muted hidden rounded-md border px-3 py-2 text-sm font-medium sm:inline-flex"
                href="/sign-up"
              >
                {messages.createAccount}
              </Link>
            </>
          )}
        </nav>
        <LanguageSwitcher locale={locale} messages={messages} />
      </div>
    </header>
  );
}

function Footer({ messages }: { messages: Messages }) {
  return (
    <footer className="border-border bg-surface border-t">
      <div className="text-muted mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <span>{messages.brand}</span>
        <span>{messages.tagline}</span>
      </div>
    </footer>
  );
}

export function AppShell({
  children,
  authenticated = false,
  locale = "en",
  messages = getMessages("en"),
}: {
  children: ReactNode;
  authenticated?: boolean;
  locale?: Locale;
  messages?: Messages;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header
        authenticated={authenticated}
        locale={locale}
        messages={messages}
      />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-10 sm:px-6 sm:py-14">
        {children}
      </main>
      <Footer messages={messages} />
    </div>
  );
}
