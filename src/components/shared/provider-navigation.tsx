"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import type { Messages } from "@/lib/i18n/messages";

export function ProviderNavigation({
  messages,
  provider,
}: {
  messages: Messages;
  provider: { id: string; name: string; slug: string; status: string };
}) {
  const pathname = usePathname() ?? "/provider";
  const [isOpen, setIsOpen] = useState(false);
  const [hash, setHash] = useState("");
  useEffect(() => {
    const updateHash = () => setHash(window.location.hash);
    updateHash();
    window.addEventListener("hashchange", updateHash);
    return () => window.removeEventListener("hashchange", updateHash);
  }, []);
  const base = `/provider/${provider.id}`;
  const publicHref =
    provider.status === "active"
      ? `/providers/${provider.slug}`
      : `${base}/preview`;
  const groups = [
    {
      label: messages.providerNavOverview,
      links: [
        {
          href: `/provider?provider=${provider.id}`,
          label: messages.providerNavOverview,
        },
      ],
    },
    {
      label: messages.providerNavOrganization,
      links: [
        { href: `${base}/profile`, label: messages.providerNavProfile },
        { href: `${base}/locations`, label: messages.providerNavLocations },
      ],
    },
    {
      label: messages.providerNavCourses,
      links: [
        { href: `${base}/programs`, label: messages.providerNavPrograms },
        { href: `${base}/sessions`, label: messages.providerNavSessions },
      ],
    },
    {
      label: messages.providerNavOperations,
      links: [
        { href: `${base}/occurrences`, label: messages.providerNavOccurrences },
        { href: `${base}/inventory`, label: messages.providerNavInventory },
        { href: `${base}/enrollments`, label: "Enrollments / 报名名单" },
        { href: `${base}/inquiries`, label: "Inquiries / 家长咨询" },
        { href: `${base}/payments`, label: "Payments / 收款与佣金" },
        { href: `${base}/team`, label: "Team / 团队邀请" },
      ],
    },
  ];

  return (
    <nav
      aria-label={messages.providerNavigation}
      className="w-full lg:w-64 lg:shrink-0"
    >
      <button
        aria-controls="provider-sidebar-links"
        aria-expanded={isOpen}
        aria-label={isOpen ? messages.closeMenu : messages.menu}
        className="border-border bg-surface w-full rounded-lg border px-4 py-3 text-left font-semibold lg:hidden"
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        {messages.providerNavigation}
      </button>
      <aside
        className={`border-border bg-surface mt-3 rounded-xl border p-4 lg:sticky lg:top-24 lg:mt-0 ${isOpen ? "block" : "hidden lg:block"}`}
        id="provider-sidebar-links"
      >
        <p className="mb-4 truncate font-semibold" title={provider.name}>
          {provider.name}
        </p>
        <div className="space-y-1">
          {groups.map((group) => (
            <div className="space-y-1" key={group.label}>
              <p className="text-muted px-3 pt-2 text-xs font-bold tracking-wide uppercase">
                {group.label}
              </p>
              {group.links.map((link) => {
                const [path] = link.href.split("#");
                const linkHash = link.href.includes("#")
                  ? link.href.slice(link.href.indexOf("#"))
                  : "";
                const active =
                  path === "/provider"
                    ? pathname === "/provider" && !hash
                    : pathname === path && (!linkHash || hash === linkHash);
                return (
                  <Link
                    aria-current={active ? "page" : undefined}
                    className={`block rounded-md px-3 py-2 text-sm font-semibold ${active ? "bg-surface-muted text-foreground" : "text-muted hover:bg-surface-muted hover:text-foreground"}`}
                    href={link.href}
                    key={link.href}
                    onClick={() => setIsOpen(false)}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
        <div className="border-border mt-5 border-t pt-4">
          <Link
            className="text-muted block px-3 py-2 text-sm underline"
            href={publicHref}
            onClick={() => setIsOpen(false)}
          >
            {messages.providerNavPublicPage}
          </Link>
          <Link
            className="text-muted block px-3 py-2 text-sm underline"
            href="/account"
            onClick={() => setIsOpen(false)}
          >
            {messages.account}
          </Link>
          <Link
            className="text-muted block px-3 py-2 text-sm underline"
            href="/provider/create"
            onClick={() => setIsOpen(false)}
          >
            {messages.providerPortalCreate}
          </Link>
          <Link
            className="text-muted block px-3 py-2 text-sm underline"
            href="/claim"
            onClick={() => setIsOpen(false)}
          >
            {messages.providerClaimAction}
          </Link>
        </div>
      </aside>
    </nav>
  );
}
