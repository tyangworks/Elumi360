import { rulesSchema } from "./rules";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { StudentList } from "./list";
const label = z.string(),
  optional = label.nullable();
const row = z.object({
  id: z.uuid(),
  trial: z.boolean().optional(),
  child: label,
  tag: label,
  course: label,
  zh: optional,
  session: label,
  sessionZh: optional,
  campus: optional,
  time: label,
  status: label,
  mark: label,
  state: label,
  feedback: optional,
  token: label,
  origin: optional,
  open: z.boolean(),
  rules: rulesSchema.optional(),
  canLeave: z.boolean().optional(),
  canMakeup: z.boolean().optional(),
  canMove: z.boolean().optional(),
  options: z.array(
    z.object({
      id: z.uuid(),
      version: label,
      title: label,
      zh: optional,
      place: optional,
      time: label,
    }),
  ),
});
export type StudentRecord = z.infer<typeof row>;
export async function StudentBoard({
  mode,
  provider,
  locale,
}: {
  mode: "family" | "teacher" | "office";
  provider?: string;
  locale: string;
}) {
  const db = await createSupabaseServerClient();
  const { data, error } = await db.rpc("student_board", {
    p_mode: mode,
    p_provider: provider,
  });
  const parsed = row.array().safeParse(data);
  if (error || !parsed.success)
    return (
      <p role="alert">
        {locale === "zh"
          ? "学员记录加载失败，请刷新。"
          : "Could not load student records. Refresh to retry."}
      </p>
    );
  return <StudentList rows={parsed.data} mode={mode} zh={locale === "zh"} />;
}
