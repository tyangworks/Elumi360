import { Balances } from "@/modules/learning/balances";
import { StudentBoard } from "@/modules/learning/board";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { lessonSchema } from "./model";
import { LessonList } from "./lesson-list";
import type { Locale } from "@/lib/i18n/locales";

export async function TeachingBoard({
  provider,
  locale,
}: {
  provider?: string;
  locale: Locale;
}) {
  const client = await createSupabaseServerClient();
  const { data, error } = await client.rpc(
    "lesson_board",
    provider ? { p_provider: provider } : {},
  );
  const parsed = lessonSchema.array().safeParse(data);
  if (error || !parsed.success)
    return (
      <p role="alert">
        {locale === "zh"
          ? "课表加载失败，请刷新重试。"
          : locale === "fr"
            ? "Calendrier indisponible."
            : "Unable to load lessons. Refresh to retry."}
      </p>
    );
  return (
    <>
      <StudentBoard
        mode={provider ? "office" : "teacher"}
        provider={provider}
        locale={locale}
      />
      {provider && <Balances provider={provider} locale={locale} />}
      <LessonList provider={provider} lessons={parsed.data} locale={locale} />
    </>
  );
}
