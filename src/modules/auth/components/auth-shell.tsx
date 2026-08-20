import type { ReactNode } from "react";
import { AppShell } from "@/components/shared/app-shell";
import { Card } from "@/components/ui/card";

export function AuthShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <AppShell>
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
