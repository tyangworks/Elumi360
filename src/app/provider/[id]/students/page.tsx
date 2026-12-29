import { ProviderModulePage } from "@/modules/providers/components/provider-module-page";
import { Board } from "@/modules/admissions/board";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { schema } from "@/modules/admissions/model";
export default async function Students({
  params,
  searchParams,
}: {
  searchParams: Promise<{ queue?: string }>;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const q = (await searchParams)?.queue;
  const queue =
    q === "renew" || q === "due" || q === "mine" || q === "open" ? q : "all";
  return ProviderModulePage({
    id,
    title: (m) =>
      m.addressLocale === "zh" ? "学员与招生" : "Students & admissions",
    children: async ({ locale }) => {
      const db = await createSupabaseServerClient();
      const { data, error } = await db.rpc("admission_board", { p_org: id });
      const result = schema.safeParse(data);
      if (error || !result.success)
        return (
          <p role="alert">
            {locale === "zh"
              ? "无法读取学员，请刷新重试。"
              : "Could not load students. Please refresh."}
          </p>
        );
      return (
        <Board
          key={id + queue}
          queue={queue}
          org={id}
          locale={locale}
          data={result.data}
        />
      );
    },
  });
}
