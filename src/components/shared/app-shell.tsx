import Link from "next/link";
import type { ReactNode } from "react";

import { getMessages, type Messages } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/locales";

import { LanguageSwitcher } from "./language-switcher";
import { PrimaryNavigation } from "./primary-navigation";
import { AdminNavigation } from "./admin-navigation";

function Header({
  authenticated,
  isAdmin,
  locale,
  messages,
}: {
  authenticated: boolean;
  isAdmin: boolean;
  locale: Locale;
  messages: Messages;
}) {
  return (
    <header className="border-border bg-surface/95 sticky top-0 z-20 border-b backdrop-blur">
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-2 px-4 sm:flex-nowrap sm:gap-4 sm:px-6">
        <Link
          className="text-foreground flex items-center gap-2 text-lg font-bold tracking-tight"
          href="/"
        >
          <span
            className="bg-accent grid h-8 w-8 place-items-center rounded-[10px_10px_10px_3px] font-serif text-xl text-white"
            aria-hidden="true"
          >
            ⌁
          </span>
          <span>{messages.brand}</span>
        </Link>
        <PrimaryNavigation
          authenticated={authenticated}
          isAdmin={isAdmin}
          messages={messages}
        />
        <LanguageSwitcher locale={locale} messages={messages} />
      </div>
    </header>
  );
}

function AdminHeader({
  locale,
  messages,
}: {
  locale: Locale;
  messages: Messages;
}) {
  return (
    <header className="border-border bg-surface sticky top-0 z-20 border-b">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          className="text-foreground flex items-center gap-2 text-lg font-bold tracking-tight"
          href="/admin"
        >
          <span
            className="bg-accent grid h-8 w-8 place-items-center rounded-[10px_10px_10px_3px] font-serif text-xl text-white"
            aria-hidden="true"
          >
            ⌁
          </span>
          <span>{messages.adminWorkspace}</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            className="text-muted rounded-md px-3 py-2 text-sm underline"
            href="/"
          >
            {messages.adminViewSite}
          </Link>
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
  );
}

function Footer({ messages }: { messages: Messages }) {
  return (
    <footer className="border-border bg-surface border-t">
      <div className="text-muted mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <span>{messages.brand}</span>
        <div className="flex flex-wrap gap-4">
          <Link className="underline" href="/discover">
            {messages.discoverFooterFamilies}
          </Link>
          <Link className="underline" href="/for-providers">
            {messages.forProviders}
          </Link>
          <Link className="underline" href="/privacy">
            Privacy
          </Link>
          <Link className="underline" href="/terms">
            Terms
          </Link>
        </div>
      </div>
    </footer>
  );
}

export function AppShell({
  children,
  authenticated = false,
  isAdmin = false,
  locale = "en",
  messages = getMessages("en"),
}: {
  children: ReactNode;
  authenticated?: boolean;
  isAdmin?: boolean;
  locale?: Locale;
  messages?: Messages;
}) {
  if (isAdmin) {
    return (
      <div className="bg-surface-muted flex min-h-screen flex-col">
        <AdminHeader locale={locale} messages={messages} />
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:gap-8 lg:py-8">
          <AdminNavigation messages={messages} />
          <main className="min-w-0 flex-1">{children}</main>
        </div>
        <Footer messages={messages} />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        authenticated={authenticated}
        isAdmin={isAdmin}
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
