import { Button } from "@/components/ui/button";
import { appConfig } from "@/config/app";
import { AppShell } from "@/components/shared/app-shell";
import { getRequestMessages } from "@/lib/i18n/server";

export default async function HomePage() {
  const { locale, messages } = await getRequestMessages();
  return (
    <AppShell locale={locale} messages={messages}>
      <section
        className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center space-y-6 text-center"
        aria-labelledby="page-title"
      >
        <p className="text-accent text-sm font-semibold tracking-[0.2em] uppercase">
          {messages.foundation}
        </p>
        <h1
          id="page-title"
          className="text-4xl font-bold tracking-tight sm:text-5xl"
        >
          {appConfig.APP_NAME}
        </h1>
        <p className="text-muted text-lg">{messages.tagline}</p>
        <p className="text-muted text-base">{messages.foundationReady}</p>
        <Button type="button" aria-label="Foundation status">
          {messages.projectRunning}
        </Button>
      </section>
    </AppShell>
  );
}
