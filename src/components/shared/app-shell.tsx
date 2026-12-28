import Link from "next/link";
import type { ReactNode } from "react";

import { getMessages, type Messages } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/locales";

import { LanguageSwitcher } from "./language-switcher";
import { PrimaryNavigation } from "./primary-navigation";
import { WorkspaceSwitch } from "./workspace-switch";
import { AdminNavigation } from "./admin-navigation";

function BrandMark() {
  return (
    <span
      className="bg-accent grid h-8 w-8 shrink-0 place-items-center rounded-lg text-sm font-bold text-white shadow-sm"
      aria-hidden="true"
    >
      E
    </span>
  );
}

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
    <header className="border-border bg-surface/90 sticky top-0 z-30 border-b backdrop-blur-md">
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-2 px-4 sm:flex-nowrap sm:gap-4 sm:px-6 lg:px-8">
        <Link
          className="text-foreground flex items-center gap-2.5 text-lg font-bold tracking-tight"
          href="/"
        >
          <BrandMark />
          <span className="flex flex-col leading-none">
            <span>{messages.brand}</span>
          </span>
        </Link>
        <PrimaryNavigation
          authenticated={authenticated}
          isAdmin={isAdmin}
          messages={messages}
        />
        <div className="flex items-center gap-2">
          <span className="border-border bg-surface-muted text-muted hidden rounded-full border px-2.5 py-1 text-xs font-semibold sm:inline-flex">
            🇨🇦 CAD
          </span>
          <LanguageSwitcher locale={locale} messages={messages} />
        </div>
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
    <header className="border-border bg-surface/95 sticky top-0 z-30 border-b backdrop-blur-md">
      <div className="mx-auto flex min-h-16 w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        <Link
          className="text-foreground flex items-center gap-2.5 text-lg font-bold tracking-tight"
          href="/admin"
        >
          <BrandMark />
          <span>{messages.adminWorkspace}</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            className="text-muted hover:bg-surface-muted hover:text-foreground rounded-lg px-3 py-2 text-sm font-medium"
            href="/"
          >
            {messages.adminViewSite}
          </Link>
          <WorkspaceSwitch current="admin" locale={locale} />
          <LanguageSwitcher locale={locale} messages={messages} />
        </div>
      </div>
    </header>
  );
}

function MobileBottomNav({
  authenticated,
  locale,
}: {
  authenticated: boolean;
  locale: Locale;
}) {
  const isZh = locale === "zh";
  return (
    <nav
      aria-label={isZh ? "移动端快捷导航" : "Mobile quick navigation"}
      className="border-border bg-surface/95 fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t px-2 py-1.5 backdrop-blur-md md:hidden"
    >
      <Link
        aria-label={isZh ? "快捷：首页" : "Quick home"}
        href="/"
        className="text-muted hover:text-accent flex flex-col items-center gap-0.5 rounded-lg py-1 text-[11px] font-medium"
      >
        <svg
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-9.5z"
          />
        </svg>
        <span aria-hidden="true">{isZh ? "首页" : "Home"}</span>
      </Link>
      <Link
        aria-label={isZh ? "快捷：发现" : "Quick discover"}
        href="/discover"
        className="text-muted hover:text-accent flex flex-col items-center gap-0.5 rounded-lg py-1 text-[11px] font-medium"
      >
        <svg
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path strokeLinecap="round" d="M20 20l-3.5-3.5" />
        </svg>
        <span aria-hidden="true">{isZh ? "发现" : "Discover"}</span>
      </Link>
      <Link
        aria-label={isZh ? "快捷：机构工作台" : "Quick provider portal"}
        href={authenticated ? "/provider" : "/for-providers"}
        className="text-muted hover:text-accent flex flex-col items-center gap-0.5 rounded-lg py-1 text-[11px] font-medium"
      >
        <svg
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 21h18M5 21V7l7-4 7 4v14M9 11h1m4 0h1M9 15h1m4 0h1"
          />
        </svg>
        <span aria-hidden="true">{isZh ? "机构" : "Providers"}</span>
      </Link>
      <Link
        aria-label={isZh ? "快捷：我的账户" : "Quick account"}
        href={authenticated ? "/account" : "/sign-in"}
        className="text-muted hover:text-accent flex flex-col items-center gap-0.5 rounded-lg py-1 text-[11px] font-medium"
      >
        <svg
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle cx="12" cy="8" r="4" />
          <path strokeLinecap="round" d="M4 20c1.5-4 14.5-4 16 0" />
        </svg>
        <span aria-hidden="true">
          {isZh
            ? authenticated
              ? "家长中心"
              : "家长登录"
            : locale === "fr"
              ? "Famille"
              : "Family"}
        </span>
      </Link>
    </nav>
  );
}

function Footer({ locale, messages }: { locale: Locale; messages: Messages }) {
  const isZh = locale === "zh";
  return (
    <footer className="border-border bg-surface mt-auto border-t pb-16 md:pb-0">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div className="space-y-3">
          <div className="text-foreground flex items-center gap-2 font-bold">
            <BrandMark />
            <span>{messages.brand}</span>
          </div>
          <p className="text-muted max-w-xs leading-6">
            {isZh
              ? "连接加拿大本地家庭与优质青少年活动机构的现代化平台。"
              : "Connecting Canadian families with trusted local classes, camps, and activities."}
          </p>
          <span className="status-pill status-pill-neutral">
            🇨🇦 Greater Toronto Area · CAD
          </span>
        </div>
        <div className="space-y-2.5">
          <p className="text-foreground text-xs font-bold tracking-wider uppercase">
            {isZh ? "探索课程" : "Marketplace"}
          </p>
          <ul className="text-muted space-y-2">
            <li>
              <Link className="hover:text-accent" href="/discover">
                {messages.discoverFooterFamilies}
              </Link>
            </li>
            <li>
              <Link className="hover:text-accent" href="/providers">
                {messages.providers}
              </Link>
            </li>
            <li>
              <Link className="hover:text-accent" href="/categories">
                {isZh ? "分类浏览" : "Categories"}
              </Link>
            </li>
          </ul>
        </div>
        <div className="space-y-2.5">
          <p className="text-foreground text-xs font-bold tracking-wider uppercase">
            {isZh ? "服务机构" : "Providers"}
          </p>
          <ul className="text-muted space-y-2">
            <li>
              <Link className="hover:text-accent" href="/for-providers">
                {messages.forProviders}
              </Link>
            </li>
            <li>
              <Link className="hover:text-accent" href="/provider/claims">
                {isZh ? "认领机构" : "Claim a Provider"}
              </Link>
            </li>
            <li>
              <Link className="hover:text-accent" href="/provider/create">
                {isZh ? "免费入驻" : "List Your Organization"}
              </Link>
            </li>
          </ul>
        </div>
        <div className="space-y-2.5">
          <p className="text-foreground text-xs font-bold tracking-wider uppercase">
            {isZh ? "条款与隐私" : "Legal"}
          </p>
          <ul className="text-muted space-y-2">
            <li>
              <Link className="hover:text-accent" href="/privacy">
                {isZh ? "隐私政策" : "Privacy"}
              </Link>
            </li>
            <li>
              <Link className="hover:text-accent" href="/terms">
                {isZh ? "服务条款" : "Terms"}
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-border text-muted border-t px-4 py-4 text-center text-xs">
        © {new Date().getFullYear()} {messages.brand}.{" "}
        {isZh ? "保留所有权利。" : "All rights reserved."}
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
      <div className="bg-background flex min-h-screen flex-col">
        <AdminHeader locale={locale} messages={messages} />
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:gap-8 lg:px-8 lg:py-8">
          <AdminNavigation messages={messages} />
          <main className="min-w-0 flex-1">{children}</main>
        </div>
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
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-8 pb-24 sm:px-6 sm:py-10 md:pb-12 lg:px-8">
        {children}
      </main>
      <Footer locale={locale} messages={messages} />
      <MobileBottomNav authenticated={authenticated} locale={locale} />
    </div>
  );
}
