import Link from "next/link";
import type { ReactNode } from "react";

function Header({ authenticated }: { authenticated: boolean }) {
  return (
    <header className="border-border bg-surface border-b">
      <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link className="text-lg font-bold tracking-tight" href="/">
          Elumi360
        </Link>
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1"
        >
          <Link
            className="hover:bg-surface-muted rounded-md px-3 py-2 text-sm font-medium"
            href="/"
          >
            Home
          </Link>
          {authenticated ? (
            <Link
              className="hover:bg-surface-muted rounded-md px-3 py-2 text-sm font-medium"
              href="/account"
            >
              Account
            </Link>
          ) : (
            <>
              <Link
                className="hover:bg-surface-muted rounded-md px-3 py-2 text-sm font-medium"
                href="/sign-in"
              >
                Sign in
              </Link>
              <Link
                className="border-border bg-surface hover:bg-surface-muted hidden rounded-md border px-3 py-2 text-sm font-medium sm:inline-flex"
                href="/sign-up"
              >
                Create account
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="border-border bg-surface border-t">
      <div className="text-muted mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <span>Elumi360</span>
        <span>Classes, camps and activities for families.</span>
      </div>
    </footer>
  );
}

export function AppShell({
  children,
  authenticated = false,
}: {
  children: ReactNode;
  authenticated?: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header authenticated={authenticated} />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-10 sm:px-6 sm:py-14">
        {children}
      </main>
      <Footer />
    </div>
  );
}
