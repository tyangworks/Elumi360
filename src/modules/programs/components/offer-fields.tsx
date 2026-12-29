"use client";
import { useState } from "react";
import { kinds, type Price } from "../offer";
export function OfferFields({
  zh,
  session = false,
  offer,
}: {
  zh: boolean;
  session?: boolean;
  offer?: Price & { course_kind?: string; pack_size?: number | null };
}) {
  const [kind, setKind] = useState(offer?.course_kind ?? "single");
  const input =
    "rounded-md border border-border bg-surface p-2 min-h-11 w-full";
  return (
    <fieldset className="bg-surface-muted space-y-3 rounded-xl p-4 text-sm">
      <legend className="font-semibold">
        {session
          ? zh
            ? "班次价格"
            : "Session pricing"
          : zh
            ? "课程形式与费用"
            : "Course format and fees"}
      </legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {!session && (
          <label>
            {zh ? "课程形式" : "Format"}
            <select
              name="course_kind"
              className={input}
              value={kind}
              onChange={(e) => setKind(e.target.value)}
            >
              {Object.entries(kinds).map(([id, t]) => (
                <option key={id} value={id}>
                  {t[zh ? 0 : 1]}
                </option>
              ))}
            </select>
          </label>
        )}
        {!session && kind === "pack" && (
          <label>
            {zh ? "每包课时数" : "Lessons per pack"}
            <input
              className={input}
              type="number"
              min={1}
              max={100000}
              name="pack_size"
              required
              defaultValue={offer?.pack_size ?? ""}
            />
          </label>
        )}
        <label>
          {kind === "pack"
            ? zh
              ? "整包费用"
              : "Pack price"
            : zh
              ? "每人每次费用"
              : "Price per person per lesson"}
          <input
            className={input}
            name="amount"
            type="number"
            min="0"
            max="1000000"
            step="0.01"
            inputMode="decimal"
            defaultValue={
              offer?.price_cents == null
                ? ""
                : (offer.price_cents / 100).toFixed(2)
            }
            placeholder={
              session
                ? zh
                  ? "沿用课程价格"
                  : "Use program price"
                : zh
                  ? "例如 35.50"
                  : "e.g. 35.50"
            }
          />
        </label>
        <label>
          {zh ? "币种" : "Currency"}
          <select
            className={input}
            name="currency"
            defaultValue={offer?.currency ?? "CAD"}
          >
            <option>CAD</option>
            <option>USD</option>
          </select>
        </label>
      </div>
      <p>
        {session
          ? zh
            ? "留空继承课程费用，填 0 则此班免费。"
            : "Leave blank to inherit the course price. Enter 0 for a free session."
          : zh
            ? "填 0 为免费，留空暂不定价。已有报名金额不变。"
            : "Enter 0 for free or leave blank to price later. Existing bookings keep their price."}
      </p>
      {!session && (
        <p>
          {kind === "pack"
            ? zh
              ? "首次确认报名时为孩子开通课时包。预约占用名额，出席或迟到才消课。"
              : "First confirmation activates the pack. Reservations hold credits. Present or late consumes one."
            : kind === "term" || kind === "series"
              ? zh
                ? "保存后设置开课日期与重复规则，再生成课次并设置容量。家长可连报同班剩余免费课次。"
                : "Set dates and recurrence, generate lessons and add capacity. Families can book the remaining free series."
              : kind === "appointment"
                ? zh
                  ? "在排课页添加可预约时段，每个时段单独设置名额。"
                  : "Add bookable time slots with individual capacities."
                : zh
                  ? "在开课计划中添加日期和名额。"
                  : "Add dates and capacity in sessions."}
        </p>
      )}
      <p className="text-muted">
        {zh
          ? "收费课程可展示价格，在线收款尚未开放。"
          : "Paid prices can be listed. Online checkout is not yet available."}
      </p>
    </fieldset>
  );
}
