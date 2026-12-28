import Link from "next/link";
import { LanguageSwitcher } from "@/components/shared/language-switcher";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shared/app-shell";
import { Card } from "@/components/ui/card";
import type { Locale } from "@/lib/i18n/locales";
import type { Messages } from "@/lib/i18n/messages";

export function AuthShell({
  title,
  business = false,
  children,
  locale,
  messages,
}: {
  title: string;
  business?: boolean;
  children: ReactNode;
  locale?: Locale;
  messages?: Messages;
}) {
  const zh = locale === "zh",
    fr = locale === "fr";
  if (business && messages && locale)
    return (
      <div className="bg-background min-h-screen">
        <header className="bg-surface border-border border-b">
          <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-2 px-4">
            <Link href="/for-providers" className="text-lg font-bold">
              Elumi360 <span className="text-accent">Business</span>
            </Link>
            <LanguageSwitcher locale={locale} messages={messages} />
          </div>
        </header>
        <main className="mx-auto grid max-w-5xl gap-6 px-4 py-8 md:grid-cols-2 md:items-center md:gap-12 md:py-16">
          <div className="space-y-4">
            <p className="text-accent text-sm font-bold">
              {messages.providerPortal}
            </p>
            <h2 className="text-3xl leading-tight font-bold">
              {zh
                ? "从机构入驻到日常招生"
                : fr
                  ? "De la création aux inscriptions"
                  : "Manage your organization and classes"}
            </h2>
            <p className="text-muted">
              {zh
                ? "已有家长账号？直接登录即可。只有获授权的机构成员才能管理课程和学员。"
                : fr
                  ? "Utilisez votre compte existant. Seuls les membres autorisés peuvent gérer les cours."
                  : "Already have a family account? Sign in with it. Only authorized members can manage classes and rosters."}
            </p>
          </div>
          <section aria-labelledby="auth-title">
            <Card className="space-y-5">
              <h1 id="auth-title" className="text-2xl font-bold">
                {title}
              </h1>
              {children}
              <Link
                className="text-accent block text-sm underline"
                href="/sign-in"
              >
                {zh ? "去家长端登录" : fr ? "Accès famille" : "Family sign-in"}
              </Link>
            </Card>
          </section>
        </main>
      </div>
    );
  return (
    <AppShell locale={locale} messages={messages}>
      <section className="mx-auto w-full max-w-md" aria-labelledby="auth-title">
        <Card className="space-y-6">
          <div className="space-y-2">
            <p className="text-accent text-sm font-semibold tracking-[0.2em] uppercase">
              Elumi360{" "}
              {messages &&
              (title === messages.createAccount || title === messages.signIn)
                ? messages.familyCenter
                : ""}
            </p>
            <h1 id="auth-title" className="text-3xl font-bold tracking-tight">
              {title}
            </h1>
          </div>
          {children}
        </Card>
      </section>
    </AppShell>
  );
}
