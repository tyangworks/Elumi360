import Link from "next/link";
import { AppShell } from "@/components/shared/app-shell";
import { getRequestMessages } from "@/lib/i18n/server";

export default async function HomePage() {
  const { locale, messages } = await getRequestMessages();
  return (
    <AppShell locale={locale} messages={messages}>
      <section
        className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-10 py-8 sm:py-16"
        aria-labelledby="page-title"
      >
        <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-6">
            <p className="text-accent text-sm font-semibold tracking-[0.2em] uppercase">
              {messages.homeEyebrow}
            </p>
            <h1
              id="page-title"
              className="text-4xl font-bold tracking-tight sm:text-6xl"
            >
              {messages.homeTitle}
            </h1>
            <p className="text-muted max-w-xl text-lg leading-8">
              {messages.homeDescription}
            </p>
            <Link
              href="/providers"
              className="bg-accent text-background hover:bg-accent-strong inline-flex min-h-11 items-center rounded-md px-5 py-3 font-semibold"
            >
              {messages.homeExploreAction}
            </Link>
          </div>
          <div className="border-border bg-surface rounded-2xl border p-6 shadow-sm sm:p-8">
            <p className="text-muted text-sm leading-6">
              {messages.homeClaimDescription}
            </p>
            <Link
              className="mt-5 inline-flex font-semibold underline"
              href="/providers"
            >
              {messages.homeClaimAction}
            </Link>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
