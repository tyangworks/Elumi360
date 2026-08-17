import { Button } from "@/components/ui/button";
import { appConfig } from "@/config/app";

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <section
        className="w-full max-w-2xl space-y-6 text-center"
        aria-labelledby="page-title"
      >
        <p className="text-sm font-semibold tracking-[0.2em] text-sky-700 uppercase">
          Foundation
        </p>
        <h1
          id="page-title"
          className="text-4xl font-bold tracking-tight sm:text-5xl"
        >
          {appConfig.APP_NAME}
        </h1>
        <p className="text-lg text-slate-600 dark:text-slate-300">
          Classes, camps and activities for families.
        </p>
        <p className="text-base text-slate-600 dark:text-slate-300">
          Development foundation ready.
        </p>
        <Button type="button" aria-label="Foundation status">
          Project foundation is running.
        </Button>
      </section>
    </main>
  );
}
