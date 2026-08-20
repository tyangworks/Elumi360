import { Button } from "@/components/ui/button";
import { appConfig } from "@/config/app";
import { AppShell } from "@/components/shared/app-shell";

export default function HomePage() {
  return (
    <AppShell>
      <section
        className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center space-y-6 text-center"
        aria-labelledby="page-title"
      >
        <p className="text-accent text-sm font-semibold tracking-[0.2em] uppercase">
          Foundation
        </p>
        <h1
          id="page-title"
          className="text-4xl font-bold tracking-tight sm:text-5xl"
        >
          {appConfig.APP_NAME}
        </h1>
        <p className="text-muted text-lg">
          Classes, camps and activities for families.
        </p>
        <p className="text-muted text-base">Development foundation ready.</p>
        <Button type="button" aria-label="Foundation status">
          Project foundation is running.
        </Button>
      </section>
    </AppShell>
  );
}
