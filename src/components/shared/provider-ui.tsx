import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="border-border flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-2">
        {eyebrow ? (
          <p className="text-accent text-xs font-bold tracking-wide uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {title}
        </h1>
        {description ? (
          <p className="text-muted max-w-3xl">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>
      ) : null}
    </header>
  );
}

export function SectionCard({
  title,
  description,
  children,
  className,
  ...props
}: HTMLAttributes<HTMLElement> & {
  title?: ReactNode;
  description?: ReactNode;
}) {
  return (
    <section
      className={cn(
        "border-border bg-surface rounded-2xl border p-5 shadow-sm",
        className,
      )}
      {...props}
    >
      {title ? <h2 className="text-xl font-semibold">{title}</h2> : null}
      {description ? (
        <p className="text-muted mt-1 text-sm">{description}</p>
      ) : null}
      {children}
    </section>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: ReactNode;
  description: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="border-border bg-surface-muted rounded-xl border border-dashed p-6 text-center">
      <h2 className="font-semibold">{title}</h2>
      <p className="text-muted mt-2 text-sm">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ message }: { message: ReactNode }) {
  return (
    <p
      className="text-danger border-danger/30 bg-danger/5 rounded-lg border p-4"
      role="alert"
    >
      {message}
    </p>
  );
}

export function StatusBadge({ children }: { children: ReactNode }) {
  return (
    <span className="bg-surface-muted text-muted inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold">
      {children}
    </span>
  );
}
