import Link from "next/link";
import { redirect } from "next/navigation";
import { getRequestMessages } from "@/lib/i18n/server";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import { getFamilyInquiries } from "@/modules/inquiries/server";

export default async function FamilyInquiriesPage() {
  const claims = await requireVerifiedAuthClaims();
  if (!claims) redirect("/sign-in?next=%2Faccount%2Finquiries");

  const [{ locale }, { inquiries }] = await Promise.all([
    getRequestMessages(),
    getFamilyInquiries(),
  ]);
  const isZh = locale === "zh";

  return (
    <section className="mx-auto w-full max-w-3xl space-y-6">
      <div className="space-y-2">
        <Link className="text-muted text-sm underline" href="/account">
          ← {isZh ? "返回账户" : "Back to Account"}
        </Link>
        <h1 className="text-3xl font-bold">
          {isZh ? "我的咨询" : "My Inquiries"}
        </h1>
      </div>

      {inquiries.length === 0 ? (
        <p className="text-muted text-sm">
          {isZh ? "暂无咨询记录。" : "No inquiries sent yet."}
        </p>
      ) : (
        <ul className="space-y-4">
          {inquiries.map((inq) => (
            <li
              key={inq.id}
              className="border-border bg-surface space-y-2 rounded-xl border p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">{inq.subject}</h2>
                <span className="bg-surface-muted rounded-full px-3 py-1 text-xs font-semibold">
                  {inq.status}
                </span>
              </div>
              <p className="text-muted text-xs">{inq.provider_name ?? ""}</p>
              <p className="text-sm">{inq.message}</p>
              {inq.reply_message ? (
                <div className="bg-surface-muted mt-3 rounded-lg p-3 text-sm">
                  <strong className="block text-xs">
                    {isZh ? "机构回复：" : "Provider Reply:"}
                  </strong>
                  <p className="mt-1">{inq.reply_message}</p>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
