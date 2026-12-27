"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function AccountDashboardNav({
  locale,
  unreadCount = 0,
}: {
  locale: string;
  unreadCount?: number;
}) {
  const isZh = locale === "zh";
  const pathname = usePathname() ?? "/account";

  const items = [
    { href: "/account", label: isZh ? "账户概览" : "Overview", exact: true },
    { href: "/account/family", label: isZh ? "家庭与收藏" : "Family & Saved" },
    { href: "/account/enrollments", label: isZh ? "我的报名" : "Enrollments" },
    { href: "/account/inquiries", label: isZh ? "我的咨询" : "Inquiries" },
    {
      href: "/account/notifications",
      label: isZh ? "消息通知" : "Notifications",
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { href: "/account/provider-claims", label: isZh ? "认领申请" : "Claims" },
    { href: "/account/profile", label: isZh ? "个人资料" : "Profile" },
    { href: "/account/security", label: isZh ? "安全设置" : "Security" },
  ];

  return (
    <nav
      aria-label={isZh ? "账户导航" : "Account navigation"}
      className="w-full lg:w-60 lg:shrink-0"
    >
      <div className="dashboard-card flex gap-1.5 overflow-x-auto p-2 lg:sticky lg:top-20 lg:flex-col lg:gap-0.5 lg:p-3">
        {items.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex shrink-0 items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                active
                  ? "bg-accent-soft text-accent font-semibold"
                  : "text-muted hover:bg-surface-muted hover:text-foreground"
              }`}
            >
              <span>{item.label}</span>
              {item.badge ? (
                <span className="bg-accent rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function AccountDashboardLayout({
  children,
  locale,
  unreadCount = 0,
}: {
  children: ReactNode;
  locale: string;
  unreadCount?: number;
}) {
  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
      <AccountDashboardNav locale={locale} unreadCount={unreadCount} />
      <div className="min-w-0 flex-1 space-y-6">{children}</div>
    </div>
  );
}
