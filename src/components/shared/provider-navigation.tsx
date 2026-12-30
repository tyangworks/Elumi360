"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import type { Messages } from "@/lib/i18n/messages";

function NavIcon({ name }: { name: string }) {
  const cls = "h-4 w-4 shrink-0 opacity-85";
  switch (name) {
    case "overview":
      return (
        <svg
          className={cls}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "profile":
      return (
        <svg
          className={cls}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 21h18M5 21V7l7-4 7 4v14"
          />
        </svg>
      );
    case "locations":
      return (
        <svg
          className={cls}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 21s7-5.5 7-11a7 7 0 10-14 0c0 5.5 7 11 7 11z"
          />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
      );
    case "programs":
      return (
        <svg
          className={cls}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 6h16M4 12h16M4 18h10"
          />
        </svg>
      );
    case "calendar":
      return (
        <svg
          className={cls}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path strokeLinecap="round" d="M8 3v4M16 3v4M3 10h18" />
        </svg>
      );
    case "users":
      return (
        <svg
          className={cls}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle cx="9" cy="8" r="3" />
          <path
            strokeLinecap="round"
            d="M3 19c1-3 11-3 12 0M16 11a2.5 2.5 0 100-5M21 19c-.5-2-2.5-3-4-3"
          />
        </svg>
      );
    case "wallet":
      return (
        <svg
          className={cls}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path strokeLinecap="round" d="M2 10h20M16 14h2" />
        </svg>
      );
    case "chat":
      return (
        <svg
          className={cls}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.8A8 8 0 1121 12z"
          />
        </svg>
      );
    default:
      return (
        <svg
          className={cls}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4" />
        </svg>
      );
  }
}

export function ProviderNavigation({
  messages,
  provider,
  locale = "en",
}: {
  messages: Messages;
  provider: { id: string; name: string; slug: string; status: string };
  locale?: string;
}) {
  const isZh = locale === "zh";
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
          icon: "overview",
        },
      ],
    },
    {
      label: messages.providerNavOrganization,
      links: [
        {
          href: `${base}/profile`,
          label: messages.providerNavProfile,
          icon: "profile",
        },
        {
          href: `${base}/locations`,
          label: messages.providerNavLocations,
          icon: "locations",
        },
        {
          href: `${base}/team`,
          label: isZh ? "团队与邀请" : "Team",
          icon: "users",
        },
      ],
    },
    {
      label: messages.providerNavCourses,
      links: [
        {
          href: `${base}/programs`,
          label: messages.providerNavPrograms,
          icon: "programs",
        },
        {
          href: `${base}/sessions`,
          label: messages.providerNavSessions,
          icon: "calendar",
        },
      ],
    },
    {
      label: messages.providerNavOperations,
      links: [
        {
          href: `${base}/teaching`,
          label: isZh
            ? "教师排班与签到"
            : locale === "fr"
              ? "Enseignants et présences"
              : "Teachers & attendance",
          icon: "users",
        },
        {
          href: `${base}/occurrences`,
          label: messages.providerNavOccurrences,
          icon: "calendar",
        },
        {
          href: `${base}/inventory`,
          label: messages.providerNavInventory,
          icon: "overview",
        },
        {
          href: "/provider/campus?org=" + provider.id,
          label: isZh ? "校区学员与报表" : "Campus rosters & reports",
          icon: "users",
        },
        {
          href: `${base}/students`,
          label: isZh ? "学员与招生" : "Students & admissions",
          icon: "users",
        },
        {
          href: `${base}/enrollments`,
          label: isZh ? "报名名单" : "Enrollments",
          icon: "users",
        },
        {
          href: `${base}/inquiries`,
          label: isZh ? "家长咨询" : "Inquiries",
          icon: "chat",
        },
        {
          href: `${base}/payments`,
          label: isZh ? "收款与佣金" : "Payments",
          icon: "wallet",
        },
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
        className="dashboard-card flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold lg:hidden"
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        <span className="truncate">{provider.name}</span>
        <span className="text-muted text-xs">{isOpen ? "▲" : "▼"}</span>
      </button>
      <aside
        className={`dashboard-card mt-3 p-4 lg:sticky lg:top-20 lg:mt-0 ${isOpen ? "block" : "hidden lg:block"}`}
        id="provider-sidebar-links"
      >
        <div className="border-border mb-4 flex items-center gap-2.5 border-b pb-3">
          <span className="bg-accent-soft text-accent grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sm font-bold">
            {provider.name.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold" title={provider.name}>
              {provider.name}
            </p>
            <span
              className={`status-pill mt-0.5 ${provider.status === "active" ? "status-pill-success" : "status-pill-neutral"}`}
            >
              {provider.status === "active"
                ? isZh
                  ? "已上线"
                  : "Active"
                : provider.status}
            </span>
          </div>
        </div>
        <div className="space-y-4">
          {groups.map((group) => (
            <div className="space-y-0.5" key={group.label}>
              <p className="text-muted px-3 pb-1 text-[11px] font-bold tracking-wider uppercase">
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
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
                      active
                        ? "bg-accent-soft text-accent font-semibold"
                        : "text-muted hover:bg-surface-muted hover:text-foreground"
                    }`}
                    href={link.href}
                    key={link.href}
                    onClick={() => setIsOpen(false)}
                  >
                    <NavIcon name={link.icon} />
                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
        <div className="border-border mt-5 space-y-1 border-t pt-4 text-sm">
          <Link
            className="text-accent hover:bg-accent-soft flex items-center justify-between rounded-lg px-3 py-2 font-semibold"
            href={publicHref}
            onClick={() => setIsOpen(false)}
          >
            <span>{messages.providerNavPublicPage}</span>
            <span aria-hidden="true">↗</span>
          </Link>
          <Link
            className="text-muted hover:bg-surface-muted hover:text-foreground block rounded-lg px-3 py-2"
            href="/provider/claims#provider-claims-history-title"
            onClick={() => setIsOpen(false)}
          >
            {messages.providerWorkspaceClaims}
          </Link>
          <Link
            className="text-muted hover:bg-surface-muted hover:text-foreground block rounded-lg px-3 py-2"
            href="/provider/create"
            onClick={() => setIsOpen(false)}
          >
            {messages.providerPortalCreate}
          </Link>
          <Link
            className="text-muted hover:bg-surface-muted hover:text-foreground block rounded-lg px-3 py-2"
            href="/provider/claims"
            onClick={() => setIsOpen(false)}
          >
            {messages.providerClaimAction}
          </Link>
        </div>
      </aside>
    </nav>
  );
}
