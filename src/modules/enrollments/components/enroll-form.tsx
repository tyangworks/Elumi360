"use client";
import { type Rules, describeRules } from "../../learning/rules";

import { kinds, type CoursePlan } from "../../programs/offer";
import Link from "next/link";
import { useRef, useState, useTransition, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMoney } from "@/modules/payments/commission";
import { authLink } from "@/modules/auth/redirects";
import type { EnrollmentQuote } from "../types";
import { createEnrollmentAction } from "../actions";

const subscribe = () => () => {};
export function EnrollmentSteps({
  occurrenceId,
  existingId,
  rules,
  plan,
  quote: q,
  locale,
  childrenOptions,
}: {
  occurrenceId: string;
  existingId?: string;
  rules?: Rules;
  plan?: CoursePlan;
  quote: EnrollmentQuote;
  locale: string;
  childrenOptions: readonly { id: string; display_name: string }[];
}) {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const zh = locale === "zh";
  const [series, setSeries] = useState(false);
  const pack = plan?.kind === "pack",
    needsChild = pack || series || plan?.kind === "trial";
  const [review, setReview] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [child, setChild] = useState("");
  const [notes, setNotes] = useState("");
  const [failure, setFailure] = useState("");
  const [result, setResult] = useState<{ id: string; status: string }>();
  const [pending, start] = useTransition();
  const busy = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const focus = () => requestAnimationFrame(() => heading.current?.focus());
  const count = Number(quantity);
  const waitlist = count > q.remaining;
  const priced = q.unit_cents != null && ["CAD", "USD"].includes(q.currency);
  const unavailable = !priced || (!waitlist && q.unit_cents > 0);
  const money = (amount: number) =>
    amount === 0
      ? zh
        ? "免费"
        : "Free"
      : `${q.currency} ${formatMoney(amount, q.currency, locale)}`;
  const date = new Intl.DateTimeFormat(zh ? "zh-CN" : "en-CA", {
    timeZone: q.timezone,
    dateStyle: "medium",
    timeStyle: "short",
  });
  const provider = `/providers/${q.provider_slug}`;
  const path = `/enroll/${occurrenceId}`;
  const participant = childrenOptions.find((c) => c.id === child)?.display_name;
  const steps = zh
    ? ["填写信息", "核对订单", "报名结果"]
    : ["Details", "Review", "Result"];
  const step = result ? 2 : review ? 1 : 0;
  function confirm() {
    if (!review || unavailable || busy.current) return;
    busy.current = true;
    setFailure("");
    const data = new FormData();
    if (rules) data.set("rules_version", rules.revision ?? "");
    if (series && plan) data.set("series", JSON.stringify(plan));
    for (const [k, v] of Object.entries({
      occurrence_id: occurrenceId,
      review_id: review,
      child_id: child,
      quantity,
      notes,
      unit_cents: String(q.unit_cents),
      currency: q.currency,
      starts_at: q.starts_at,
      ends_at: q.ends_at,
      waitlist: waitlist ? "yes" : "no",
    }))
      data.set(k, v);
    start(async () => {
      try {
        const res = await createEnrollmentAction(data);
        if (!res.ok || !res.enrollmentId || !res.status) {
          setFailure(res.error ?? "unknown");
          return;
        }
        setResult({ id: res.enrollmentId, status: res.status });
        focus();
      } catch {
        setFailure("unknown");
      } finally {
        busy.current = false;
      }
    });
  }
  return (
    <div className="space-y-5">
      {existingId && !result ? (
        <div className="border-border bg-surface-muted rounded-lg border p-4">
          <p>
            {zh
              ? "你已有该场次的订单或候补记录。请先核对，避免重复报名。"
              : "You already have an order or waitlist entry for this session. Check it before booking again."}
          </p>
          <Link
            className="text-accent underline"
            href={`/account/enrollments#order-${existingId}`}
          >
            {zh ? "查看已有记录" : "View existing enrollment"}
          </Link>
        </div>
      ) : null}
      <ol className="grid grid-cols-3 gap-2 text-sm">
        {steps.map((name, index) => (
          <li
            key={name}
            aria-current={step === index ? "step" : undefined}
            className={`border-t-4 pt-2 ${index <= step ? "border-accent font-semibold" : "border-border text-muted"}`}
          >
            {index + 1}. {name}
          </li>
        ))}
      </ol>
      <article className="border-border bg-surface rounded-2xl border p-5">
        <p className="text-muted text-sm">{q.provider_name}</p>
        <h2 className="mt-1 text-xl font-semibold">
          {zh ? q.program_zh : q.program_en}
        </h2>
        <p>
          {zh ? q.session_zh : q.session_en} ·{" "}
          {plan && kinds[plan.kind][zh ? 0 : 1]}
        </p>
        {pack && (
          <p className="text-accent font-semibold">
            {zh
              ? `每包 ${plan?.size} 课时 · 以下为整包价格。首次确认时开通，之后每次预约占用 1 课时。已有课时包以家庭档案为准。`
              : `${plan?.size} lessons per pack · Pack price below. The first confirmation activates the pack. Each booking holds one credit. Check existing balances in Family.`}
          </p>
        )}
        {rules && (
          <p className="bg-surface-muted rounded-lg p-3 text-sm">
            {describeRules(rules, zh)}{" "}
            {pack &&
              rules.validity_days &&
              (zh
                ? `新包开通后 ${rules.validity_days} 天有效。`
                : `New packs valid for ${rules.validity_days} days from activation.`)}
          </p>
        )}
        {series && plan && (
          <div className="rounded-xl border p-3">
            <strong>
              {zh ? "连报课次" : "Series dates"} × {plan.dates.length}
            </strong>
            {plan.dates.map((x) => (
              <p key={x.id}>{x.time}</p>
            ))}
          </div>
        )}
        <p className="mt-3">
          {date
            .formatRange(new Date(q.starts_at), new Date(q.ends_at))
            .replace(/[\u00a0\u202f]/g, " ")}{" "}
          · {q.timezone}
        </p>
        <p>
          {q.place ||
            (zh
              ? "上课地点请向机构确认"
              : "Contact the provider for class location")}
        </p>
        {!result ? (
          <p className="text-muted mt-3 text-sm">
            {zh ? `剩余 ${q.remaining} 个名额` : `${q.remaining} spots left`}
            {priced
              ? ` · ${money(q.unit_cents)}${zh ? " / 人" : " per person"}`
              : ""}
          </p>
        ) : null}
      </article>
      {!review && priced && q.unit_cents > 0 && q.remaining > 0 ? (
        <p className="text-muted text-sm">
          {zh
            ? "目前不能在线支付。可核对费用或直接咨询机构，无需填写个人信息。"
            : "Online payment is unavailable. Review the price or contact the provider without entering participant details."}
        </p>
      ) : null}
      <h2 ref={heading} tabIndex={-1} className="text-xl font-semibold">
        {result
          ? result.status === "confirmed"
            ? zh
              ? "报名已确认"
              : "Enrollment confirmed"
            : result.status === "waitlisted"
              ? zh
                ? "已加入候补名单"
                : "On the waitlist"
              : zh
                ? "请查看最新订单状态"
                : "Check your current order status"
          : steps[step]}
      </h2>
      {result ? (
        <div className="space-y-4">
          <p>
            {result.status === "waitlisted"
              ? zh
                ? "尚未获得名额，未收款。"
                : "No place confirmed. No payment taken."
              : result.status === "confirmed"
                ? zh
                  ? "请按上方时间参加课程。如需确认地点或准备事项，可直接咨询机构。"
                  : "Use the schedule above. Ask the provider about directions or what to bring."
                : null}
          </p>
          <Link
            className="text-accent font-semibold underline"
            href={`/account/enrollments#order-${result.id}`}
          >
            {zh ? "查看报名记录" : "View enrollment"}
          </Link>
          {childrenOptions.length > 1 && (
            <a className="block underline" href={path}>
              {zh ? "为另一个孩子报名" : "Enroll another child"}
            </a>
          )}
        </div>
      ) : !priced ? (
        <p role="alert">
          {zh
            ? "该场次费用尚未确认，暂不能报名。"
            : "Pricing is unavailable. Enrollment is paused."}
        </p>
      ) : !review ? (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            setReview(crypto.randomUUID());
            focus();
          }}
        >
          <label className="block">
            {zh ? "报名人数" : "Number of participants"}
            <Input
              className="mt-2 max-w-36"
              type="number"
              required
              min={1}
              max={20}
              disabled={!ready || !!child || needsChild}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </label>
          <p className="text-sm">
            {zh
              ? "每位孩子请单独报名，以便独立签到和请假。不关联的团体报名共用签到。"
              : "Book each child separately for individual attendance and leave. Unlinked groups share attendance."}{" "}
            <Link className="underline" href="/account/family">
              {zh ? "添加孩子" : "Add a child"}
            </Link>
          </p>
          {plan &&
            plan.dates.length > 1 &&
            plan.dates.some((x) => x.id === occurrenceId) &&
            q.unit_cents === 0 && (
              <label className="block rounded-xl border p-3">
                <input
                  type="checkbox"
                  checked={series}
                  disabled={!ready || plan.dates.some((x) => !x.available)}
                  onChange={(e) => {
                    setSeries(e.target.checked);
                    setQuantity("1");
                  }}
                />{" "}
                {zh
                  ? "连报本班同校区剩余免费课次"
                  : "Book remaining free lessons at this campus"}{" "}
                × {plan.dates.length}{" "}
                {plan.dates.some((x) => !x.available) &&
                  (zh
                    ? "（部分课次暂无名额或未开放）"
                    : "(Some dates unavailable)")}
              </label>
            )}
          {needsChild && (
            <p>
              {childrenOptions.length
                ? zh
                  ? "请为孩子单独报名。"
                  : "Select a child to continue."
                : zh
                  ? "请先在家庭档案添加孩子，再返回此处报名。"
                  : "Add a child in Family first, then return to complete enrollment."}
            </p>
          )}
          {childrenOptions.length ? (
            <label className="block">
              {needsChild
                ? zh
                  ? "选择孩子"
                  : "Child profile"
                : zh
                  ? "关联孩子（可选）"
                  : "Child profile (optional)"}
              <select
                className="border-border bg-surface mt-2 block min-h-11 w-full rounded-md border px-3"
                disabled={!ready}
                required={needsChild}
                value={child}
                onChange={(e) => {
                  setChild(e.target.value);
                  if (e.target.value) setQuantity("1");
                }}
              >
                <option value="">
                  {needsChild
                    ? zh
                      ? "请选择孩子"
                      : "Select a child"
                    : zh
                      ? "不关联"
                      : "None"}
                </option>
                {childrenOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.display_name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label className="block">
            {zh ? "报名备注（可选）" : "Enrollment notes (optional)"}
            <textarea
              className="border-border bg-surface mt-2 block w-full rounded-md border p-3"
              rows={3}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>
          <p className="text-muted text-sm">
            {zh
              ? "下一步核对信息，暂不占位或扣款。"
              : "Review first. No reservation or charge yet."}
          </p>
          <Button type="submit" disabled={!ready || (needsChild && !child)}>
            {zh ? "下一步：核对订单" : "Review enrollment"}
          </Button>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="bg-surface-muted space-y-2 rounded-xl p-4">
            <p>
              {money(q.unit_cents)} × {count}
              {participant ? ` · ${participant}` : ""}
            </p>
            {notes ? <p className="break-words">{notes}</p> : null}
            <p className="text-lg font-semibold">
              {zh ? "课程合计" : "Course total"} · {money(q.unit_cents * count)}
            </p>
          </div>
          {waitlist ? (
            <p role="status">
              {zh
                ? "当前名额不足。提交后仅加入候补名单，不确认名额、不扣款。"
                : "Not enough spots. Joining the waitlist does not reserve a spot or charge you."}
            </p>
          ) : unavailable ? (
            <p role="alert">
              {zh
                ? "该场次暂未开放在线支付。尚未下单或占位，请联系机构确认报名方式。"
                : "Online payment is unavailable. No order or hold was created. Contact the provider about enrollment."}
            </p>
          ) : null}
          {failure ? (
            <div role="alert" className="space-y-2">
              {failure === "pack_blocked" ? (
                <Link className="underline" href="/account/family#balances">
                  {zh
                    ? "课时包已冻结或上课时间超出有效期，请查看余额并联系机构。"
                    : "Pack frozen or outside validity. Check balances and contact the provider."}
                </Link>
              ) : failure === "empty_pack" || failure === "conflict" ? (
                <Link href="/account/family" className="underline">
                  {failure === "empty_pack"
                    ? zh
                      ? "可预约课时不足，查看课时记录"
                      : "Not enough available credits. Check balances."
                    : zh
                      ? "该孩子已有时间冲突，查看课表"
                      : "Schedule conflict. Check the child’s lessons."}
                </Link>
              ) : failure === "duplicate_child" ? (
                <a href={path} className="underline">
                  {zh
                    ? "此孩子已报名或候补，点击改选其他孩子。"
                    : "Already enrolled or waitlisted. Choose another child."}
                </a>
              ) : failure === "unauthorized" ? (
                <Link className="underline" href={authLink("/sign-in", path)}>
                  {zh ? "登录已过期，请重新登录" : "Sign in again to continue"}
                </Link>
              ) : failure === "review_changed" ? (
                <a className="underline" href={path}>
                  {zh
                    ? "价格、时间或名额已变化，请重新核对"
                    : "Price, schedule or availability changed. Reload to review."}
                </a>
              ) : (
                <>
                  <p>
                    {zh
                      ? "未能确认结果，请先查看报名记录，或重试同一笔请求。"
                      : "Could not confirm the result. Check your enrollments or retry this request."}
                  </p>
                  <Link href="/account/enrollments" className="underline">
                    {zh ? "查看报名记录" : "View enrollments"}
                  </Link>
                </>
              )}
            </div>
          ) : null}
          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              disabled={
                pending ||
                (!!failure &&
                  !["empty_pack", "conflict", "pack_blocked"].includes(failure))
              }
              onClick={() => {
                setFailure("");
                setReview("");
                focus();
              }}
            >
              {zh ? "返回修改" : "Edit details"}
            </Button>
            {!unavailable ? (
              <Button
                disabled={
                  pending ||
                  failure === "duplicate_child" ||
                  failure === "review_changed" ||
                  failure === "unauthorized"
                }
                onClick={confirm}
              >
                {pending
                  ? zh
                    ? "提交中…"
                    : "Submitting…"
                  : failure
                    ? zh
                      ? "重试"
                      : "Retry"
                    : waitlist
                      ? zh
                        ? "确认加入候补"
                        : "Join waitlist"
                      : zh
                        ? "确认免费报名"
                        : "Confirm free enrollment"}
              </Button>
            ) : null}
          </div>
        </div>
      )}
      <Link
        className="text-accent inline-block underline"
        href={`${provider}#provider-inquiry`}
      >
        {zh ? "咨询机构" : "Contact provider"}
      </Link>
    </div>
  );
}
