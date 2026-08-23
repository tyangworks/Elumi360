import Link from "next/link";

import type { Messages } from "@/lib/i18n/messages";

export function AdminNavigation({ messages }: { messages: Messages }) {
  const groups = [
    {
      label: messages.adminWorkspace,
      links: [{ href: "/admin", label: messages.adminProviders }],
    },
    {
      label: messages.adminMarketplace,
      links: [
        { href: "/admin/operations", label: messages.adminOperations },
        { href: "/admin/taxonomy", label: messages.adminTaxonomy },
      ],
    },
    {
      label: messages.adminData,
      links: [{ href: "/admin/imports", label: messages.adminImportWorkbench }],
    },
    {
      label: messages.adminOperationsGroup,
      links: [{ href: "/admin/audit", label: messages.adminAuditTitle }],
    },
  ];

  return (
    <nav
      aria-label={messages.adminNavigation}
      className="border-border bg-surface-muted rounded-xl border p-3"
    >
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        {groups.map((group) => (
          <div key={group.label} className="min-w-32">
            <p className="text-muted text-xs font-bold tracking-wide uppercase">
              {group.label}
            </p>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
              {group.links.map((link) => (
                <Link
                  key={link.href}
                  className="text-accent rounded-md px-1 py-1 text-sm font-semibold underline"
                  href={link.href}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </nav>
  );
}
