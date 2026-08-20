import type { ReactNode } from "react";
import { AppShell } from "@/components/shared/app-shell";
import { Card } from "@/components/ui/card";
import type { Locale } from "@/lib/i18n/locales";
import type { Messages } from "@/lib/i18n/messages";

export function AuthShell({
  title,
  children,
  locale,
  messages,
}: {
  title: string;
  children: ReactNode;
  locale?: Locale;
  messages?: Messages;
}) {
  return (
    <AppShell locale={locale} messages={messages}>
      <section className="mx-auto w-full max-w-md" aria-labelledby="auth-title">
        <Card className="space-y-6">
          <div className="space-y-2">
            <p className="text-accent text-sm font-semibold tracking-[0.2em] uppercase">
              Elumi360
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
