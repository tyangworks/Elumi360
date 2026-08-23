"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import type { Messages } from "@/lib/i18n/messages";

const publicLinks = [
  { href: "/", key: "home" as const },
  { href: "/providers", key: "providers" as const },
  { href: "/categories", key: "browseByCategory" as const },
];

export function PrimaryNavigation({
  authenticated,
  isAdmin,
  messages,
}: {
  authenticated: boolean;
  isAdmin: boolean;
  messages: Messages;
}) {
  const pathname = usePathname() ?? "/";
  const [isOpen, setIsOpen] = useState(true);
  const links = [
    ...publicLinks,
    { href: "/for-providers", key: "forProviders" as const },
    ...(authenticated
      ? [{ href: "/account", key: "account" as const }]
      : [
          { href: "/sign-in", key: "signIn" as const },
          { href: "/sign-up", key: "createAccount" as const },
        ]),
    ...(authenticated && isAdmin
      ? [
          { href: "/admin", key: "adminProviders" as const },
          { href: "/admin/taxonomy", key: "adminTaxonomy" as const },
          { href: "/admin/imports", key: "adminImportWorkbench" as const },
          { href: "/admin/audit", key: "adminAuditTitle" as const },
        ]
      : []),
  ];

  return (
    <nav aria-label="Primary navigation" className="primary-navigation">
      <button
        aria-controls="primary-navigation-links"
        aria-expanded={isOpen}
        aria-label={isOpen ? messages.closeMenu : messages.menu}
        className="primary-navigation__toggle border-border rounded-md border px-3 py-2 text-sm font-semibold"
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        <span aria-hidden="true">{isOpen ? "×" : "☰"}</span>
        <span className="sr-only">
          {isOpen ? messages.closeMenu : messages.menu}
        </span>
      </button>
      <div
        className={`primary-navigation__links ${isOpen ? "" : "is-closed"}`}
        id="primary-navigation-links"
      >
        {links.map(({ href, key }) => {
          const active =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={`rounded-md px-3 py-2 text-sm font-medium ${
                active
                  ? "bg-surface-muted text-foreground font-bold"
                  : "text-muted hover:bg-surface-muted hover:text-foreground"
              }`}
              href={href}
              key={href}
            >
              {messages[key]}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
