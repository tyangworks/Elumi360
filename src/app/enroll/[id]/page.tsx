import { rulesSchema } from "@/modules/learning/rules";
import { planSchema } from "@/modules/programs/offer";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { AppShell } from "@/components/shared/app-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { authLink } from "@/modules/auth/redirects";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { getFamilyChildren } from "@/modules/families/server";
import { EnrollmentSteps } from "@/modules/enrollments/components/enroll-form";

export default async function EnrollPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const claims = await getVerifiedAuthClaims();
  if (!claims) redirect(authLink("/sign-in", `/enroll/${id}`));
  const client = await createSupabaseServerClient();
  const [{ locale, messages }, quote, family, existing, plan, terms] =
    await Promise.all([
      getRequestMessages(),
      client.rpc("enrollment_quote", { p_occurrence: id }).maybeSingle(),
      getFamilyChildren(),
      client
        .from("enrollments")
        .select("id")
        .eq("family_profile_id", claims.sub)
        .eq("occurrence_id", id)
        .in("status", ["confirmed", "pending_payment", "waitlisted"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      client.rpc("course_plan", { p_slot: id }),
      client.rpc("booking_terms", { p_slot: id }),
    ]);
  const rules = rulesSchema.nullable().safeParse(terms.data);
  const schedule = planSchema.nullable().safeParse(plan.data);
  const zh = locale === "zh";
  return (
    <AppShell authenticated locale={locale} messages={messages}>
      <section className="mx-auto max-w-3xl space-y-6">
        <Link
          className="text-accent underline"
          href={
            quote.data
              ? `/providers/${quote.data.provider_slug}#provider-inventory`
              : "/discover"
          }
        >
          {zh ? "← 返回选择场次" : "← Back to activities"}
        </Link>
        <h1 className="text-3xl font-semibold">
          {zh ? "课程报名" : "Enrollment"}
        </h1>
        {terms.error ||
        !rules.success ||
        !schedule.success ||
        plan.error ||
        quote.error ||
        family.error ||
        existing.error ? (
          <div role="alert">
            {zh
              ? "报名信息加载失败，尚未下单。"
              : "Could not load enrollment information. No order placed."}{" "}
            <a className="underline" href={`/enroll/${id}`}>
              {zh ? "重试" : "Retry"}
            </a>
          </div>
        ) : !quote.data ? (
          <p role="alert">
            {zh
              ? "该场次已结束或暂不开放报名，请选择其他场次。"
              : "This session has ended or is unavailable. Choose another session."}
          </p>
        ) : (
          <EnrollmentSteps
            key={id}
            occurrenceId={id}
            existingId={existing.data?.id}
            rules={rules.data ?? undefined}
            plan={schedule.data ?? undefined}
            quote={quote.data}
            locale={locale}
            childrenOptions={family.children.map(({ id, display_name }) => ({
              id,
              display_name,
            }))}
          />
        )}
      </section>
    </AppShell>
  );
}
