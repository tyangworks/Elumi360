import Link from "next/link";
import { redirect } from "next/navigation";
import { getRequestMessages } from "@/lib/i18n/server";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import { getNotifications } from "@/modules/inquiries/server";
import { markNotificationReadAction } from "@/modules/inquiries/actions";
import { Button } from "@/components/ui/button";

export default async function NotificationsPage() {
  const claims = await requireVerifiedAuthClaims();
  if (!claims) redirect("/sign-in?next=%2Faccount%2Fnotifications");

  const [{ locale }, { notifications, unreadCount }] = await Promise.all([
    getRequestMessages(),
    getNotifications(),
  ]);
  const isZh = locale === "zh";

  return (
    <section className="mx-auto w-full max-w-3xl space-y-6">
      <div className="space-y-2">
        <Link className="text-muted text-sm underline" href="/account">
          ← {isZh ? "返回账户" : "Back to Account"}
        </Link>
        <h1 className="text-3xl font-bold">
          {isZh ? "消息通知" : "Notifications"}
          {unreadCount > 0 ? (
            <span className="bg-accent ml-2 rounded-full px-2.5 py-0.5 text-sm text-white">
              {unreadCount}
            </span>
          ) : null}
        </h1>
      </div>

      {notifications.length === 0 ? (
        <p className="text-muted text-sm">
          {isZh ? "暂无新通知。" : "No notifications yet."}
        </p>
      ) : (
        <ul className="space-y-3">
          {notifications.map((note) => (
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
                    <Link className="text-accent inline-block text-xs underline" href={note.href}>
                      {isZh ? "查看详情 →" : "View details →"}
                    </Link>
                  ) : null}
                </div>
                {!note.read_at ? (
                  <form
                    action={async () => {
                      "use server";
                      await markNotificationReadAction(note.id);
                    }}
                  >
                    <Button type="submit" variant="outline">
                      {isZh ? "标为已读" : "Mark read"}
                    </Button>
                  </form>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
