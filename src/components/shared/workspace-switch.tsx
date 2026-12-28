import Link from "next/link";
import type { Locale } from "@/lib/i18n/locales";

export function WorkspaceSwitch({
  locale,
  current,
  admin = false,
}: {
  locale: Locale;
  current: "family" | "business" | "admin";
  admin?: boolean;
}) {
  const t = (en: string, zh: string, fr: string) =>
    locale === "zh" ? zh : locale === "fr" ? fr : en;
  const choices = [
    {
      id: "family",
      href: "/account",
      title: t("Family center", "家长中心", "Espace famille"),
    },
    {
      id: "business",
      href: "/provider",
      title: t("Provider workspace", "机构工作台", "Espace fournisseur"),
    },
    ...(admin || current === "admin"
      ? [
          {
            id: "admin",
            href: "/admin",
            title: t("Administration", "平台管理", "Administration"),
          },
        ]
      : []),
  ];
  return (
    <details className="relative text-sm">
      <summary className="border-border bg-surface hover:bg-surface-muted flex min-h-10 cursor-pointer list-none items-center gap-1 rounded-full border px-3 font-semibold whitespace-nowrap">
        {t("Switch", "切换身份", "Changer")} <span aria-hidden="true">⌄</span>
      </summary>
      <div className="border-border bg-surface absolute right-0 z-50 mt-2 w-56 space-y-1 rounded-xl border p-2 shadow-lg">
        <p className="text-muted px-3 py-2 text-xs">
          {t(
            "One account · Separate workspaces",
            "同一账号 · 独立工作空间",
            "Un compte · Plusieurs espaces",
          )}
        </p>
        {choices.map((c) =>
          c.id === current ? (
            <div
              key={c.id}
              aria-current="page"
              className="bg-accent-soft text-accent rounded-lg px-3 py-3 font-semibold"
            >
              {c.title} ✓
            </div>
          ) : (
            <Link
              key={c.id}
              href={c.href}
              className="hover:bg-surface-muted block rounded-lg px-3 py-3 font-medium"
            >
              {c.title} →
            </Link>
          ),
        )}
      </div>
    </details>
  );
}
