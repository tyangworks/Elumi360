import type { ReactNode } from "react";

export function AuthShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-6 py-16">
      <section className="w-full space-y-6" aria-labelledby="auth-title">
        <div className="space-y-2">
          <p className="text-sm font-semibold tracking-[0.2em] text-sky-700 uppercase">
            Elumi360
          </p>
          <h1 id="auth-title" className="text-3xl font-bold tracking-tight">
            {title}
          </h1>
        </div>
        {children}
      </section>
    </main>
  );
}
