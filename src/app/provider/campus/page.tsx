import { VisitingRoll } from "@/modules/campus/visiting-roll";
import { ApprovalCenter } from "@/modules/campus/approval-center";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getRequestMessages } from "@/lib/i18n/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { directory } from "@/modules/campus/model";
import { readPage } from "@/modules/campus/actions";
import { Desk } from "@/modules/campus/desk";
export default async function CampusPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  if (!(await requireVerifiedAuthClaims()))
    redirect("/provider/sign-in?next=%2Fprovider%2Fcampus");
  const { locale } = await getRequestMessages(),
    zh = locale === "zh";
  const q = await searchParams,
    db = await createSupabaseServerClient();
  const { data, error } = await db.rpc("campus_list");
  const list = directory.safeParse(data);
  const camps = list.success ? list.data : [];
  const c = q.site
    ? camps.find((l) => l.id === q.site)
    : q.org
      ? camps.find((l) => l.org === q.org)
      : camps[0];
  const group = q.group
    ? c?.classes.find((g) => g.id === q.group)
    : c?.classes[0];
  const page = Math.max(1, Number(q.page) || 1);
  const f = {
    p_location: c?.id ?? "",
    p_class: group?.id ?? "",
    p_slot: q.slot ?? "",
    p_query: q.search ?? "",
    p_online: q.source === "online",
    p_month: q.month ?? "",
  };
  const result = group ? await readPage(f, page) : null;
  return (
    <main className="mx-auto max-w-6xl space-y-5 px-4 py-8">
      <Link className="underline" href="/provider">
        {zh ? "返回机构工作台" : "Provider workspace"}
      </Link>
      <h1 className="text-3xl font-bold">
        {zh ? "校区学员与报表" : "Campus rosters & reports"}
      </h1>
      {error || !list.success ? (
        <p role="alert">
          {zh ? "加载失败，请刷新" : "Unable to load campuses."}
        </p>
      ) : !c || (q.group && !group) ? (
        <p>
          {zh ? "无此校区管理权限。" : "No access to this campus."}{" "}
          <Link href="/provider/campus" className="underline">
            {zh ? "查看已授权校区" : "Authorized campuses"}
          </Link>
        </p>
      ) : (
        <>
          <VisitingRoll zh={zh} />
          <ApprovalCenter key={c.org} org={c.org} zh={zh} owner={c.owner} />
          <Desk
            key={JSON.stringify(q) + c.id}
            camps={camps}
            site={c}
            f={f}
            data={result}
            page={page}
            zh={zh}
          />
        </>
      )}
    </main>
  );
}
