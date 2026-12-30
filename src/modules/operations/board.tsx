import { createSupabaseServerClient } from "@/lib/supabase/server";
import { report } from "./model";
import { Workday } from "./workday";
import Link from "next/link";
export async function Operations({
  org,
  zh,
  month,
  campus,
}: {
  org: string;
  zh: boolean;
  month?: string;
  campus?: string;
}) {
  const db = await createSupabaseServerClient();
  const args = {
    p_org: org,
    p_month: month ?? "",
    p_campus: campus ?? "",
  };
  const [main, extra] = await Promise.all([
    db.rpc("provider_operations", args),
    db.rpc("campus_summary", args),
  ]);
  const result = report.safeParse(Object.assign({}, main.data, extra.data));
  if (main.error || extra.error || !result.success)
    return (
      <p role="alert">
        {zh ? "经营数据读取失败。" : "Operations unavailable. "}
        <Link className="underline" href={"/provider?provider=" + org}>
          {zh ? "重置条件并重试" : "Reset filters and retry"}
        </Link>
      </p>
    );
  return (
    <Workday
      key={[org, campus, result.data.month].join("/")}
      org={org}
      zh={zh}
      data={result.data}
      campus={campus ?? ""}
    />
  );
}
