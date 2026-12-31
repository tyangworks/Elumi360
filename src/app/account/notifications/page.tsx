import { FamilyInbox } from "@/modules/campus/family-inbox";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getRequestMessages } from "@/lib/i18n/server";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import { getNotifications } from "@/modules/inquiries/server";
import {
  InboxError,
  MarkRead,
} from "@/modules/inquiries/components/inbox-feedback";

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const claims = await requireVerifiedAuthClaims();
  if (!claims) redirect("/sign-in?next=%2Faccount%2Fnotifications");

  const [{ locale }, { notifications, unreadCount, error }] = await Promise.all(
    [getRequestMessages(), getNotifications()],
  );
  const db = await createSupabaseServerClient();
  const { data } = await db.rpc("inbox_tasks");
  const unread = (await searchParams).filter === "unread";
  const items = unread
    ? notifications.filter((n) => !n.read_at)
    : notifications;
  const isZh = locale === "zh";

  return (
    <section className="space-y-6">
      <div className="dashboard-card space-y-1 p-6">
        <h1 className="text-2xl font-bold sm:text-3xl">
          {isZh ? "消息通知" : "Notifications"}
          {unreadCount > 0 ? (
            <span className="bg-accent ml-2 rounded-full px-2.5 py-0.5 text-sm text-white">
              {unreadCount}
            </span>
          ) : null}
        </h1>
      </div>

      <FamilyInbox
        data={data}
        zh={isZh}
        notes={notifications.map((n) => ({
          id: n.id,
          body: isZh ? n.body_zh : n.body_en,
        }))}
      />
      <nav className="flex gap-4">
        <Link
          className={unread ? "" : "font-bold underline"}
          href="/account/notifications"
        >
          {isZh ? "全部" : "All"}
        </Link>
        <Link
          className={unread ? "font-bold underline" : ""}
          href="/account/notifications?filter=unread"
        >
          {isZh ? "未读" : "Unread"} ({unreadCount})
        </Link>
      </nav>
      {error ? (
        <InboxError locale={locale} />
      ) : items.length === 0 ? (
        <p className="text-muted text-sm">
          {isZh ? "暂无新通知。" : "No notifications yet."}
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((note) => (
            <li
              key={note.id}
              className={`border-border rounded-xl border p-4 ${note.read_at ? "bg-surface" : "bg-surface-muted"}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="font-semibold">
                    {isZh ? note.title_zh : note.title_en}
                  </h2>
                  <p className="text-muted text-sm">
                    {isZh ? note.body_zh : note.body_en}
                  </p>
                  {note.href ? (
                    <Link
                      className="text-accent inline-block text-xs underline"
                      href={note.href}
                    >
                      {isZh ? "查看详情 →" : "View details →"}
                    </Link>
                  ) : null}
                </div>
                {!note.read_at ? (
                  <MarkRead id={note.id} locale={locale} />
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
