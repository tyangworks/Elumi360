"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import type { Messages } from "@/lib/i18n/messages";

export function AdminNavigation({ messages }: { messages: Messages }) {
  const pathname = usePathname() ?? "/admin";
  const [isOpen, setIsOpen] = useState(false);
  const [hash, setHash] = useState("");
  useEffect(() => {
    const updateHash = () => setHash(window.location.hash);
    updateHash();
    window.addEventListener("hashchange", updateHash);
    return () => window.removeEventListener("hashchange", updateHash);
  }, []);
  const groups = [
    {
      key: "overview",
      label: messages.adminWorkspace,
      links: [{ href: "/admin", label: messages.adminWorkspace }],
    },
    {
      key: "marketplace",
      label: messages.adminMarketplace,
      links: [
        { href: "/admin", label: messages.adminProviders },
        { href: "/admin/operations#claims", label: messages.adminClaims },
        { href: "/admin/taxonomy", label: messages.adminTaxonomy },
      ],
    },
    {
      key: "data",
      label: messages.adminData,
      links: [{ href: "/admin/imports", label: messages.adminImportWorkbench }],
    },
    {
      key: "operations",
      label: messages.adminOperationsGroup,
      links: [
        {
          href: "/admin/operations#operations",
          label: messages.adminOperations,
        },
        { href: "/admin/audit", label: messages.adminAuditTitle },
      ],
    },
  ];

  return (
    <nav
      aria-label={messages.adminNavigation}
      className="w-full lg:w-64 lg:shrink-0"
    >
      <button
        aria-controls="admin-sidebar-links"
        aria-expanded={isOpen}
        aria-label={isOpen ? messages.closeMenu : messages.menu}
        className="border-border bg-surface w-full rounded-lg border px-4 py-3 text-left font-semibold lg:hidden"
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        {messages.adminNavigation}
      </button>
      <aside
        className={`border-border bg-surface mt-3 rounded-xl border p-4 lg:sticky lg:top-24 lg:mt-0 ${isOpen ? "block" : "hidden lg:block"}`}
        id="admin-sidebar-links"
      >
        <div className="space-y-5">
          {groups.map((group) => (
            <section
              key={group.key}
              aria-labelledby={`admin-group-${group.key}`}
            >
              <h2
                className="text-muted text-xs font-bold tracking-wide uppercase"
                id={`admin-group-${group.key}`}
              >
                {group.label}
              </h2>
              <div className="mt-2 space-y-1">
                {group.links.map((link) => {
                  const [linkPath, linkHash] = link.href.split("#");
                  const isOperationsSurface = linkPath === "/admin/operations";
                  const active =
                    linkPath === "/admin"
                      ? group.key === "overview" && pathname === "/admin"
                      : pathname.startsWith(linkPath) &&
                        (!isOperationsSurface ||
                          hash === `#${linkHash}` ||
                          (!hash && linkHash === "operations"));
                  return (
                    <Link
                      key={`${group.label}-${link.href}-${link.label}`}
                      aria-current={active ? "page" : undefined}
                      className={`block rounded-md px-3 py-2 text-sm font-semibold ${
                        active
                          ? "bg-surface-muted text-foreground"
                          : "text-muted hover:bg-surface-muted hover:text-foreground"
                      }`}
                      href={link.href}
                      onClick={() => setIsOpen(false)}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </aside>
    </nav>
  );
}
