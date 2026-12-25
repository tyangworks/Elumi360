"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createEnrollmentAction } from "../actions";

export function EnrollButtonForm({
  occurrenceId,
  locale,
  childrenOptions,
}: {
  occurrenceId: string;
  locale: string;
  childrenOptions: readonly { id: string; display_name: string }[];
}) {
  const isZh = locale === "zh";
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  function handleEnroll(formData: FormData) {
    setStatusMessage(null);
    startTransition(async () => {
      const result = await createEnrollmentAction(formData);
      if (!result.ok) {
        setStatusMessage(
          isZh ? "报名失败，请确认登录后重试。" : "Could not create enrollment. Please try again.",
        );
        return;
      }
      if (result.redirectUrl) {
        window.location.href = result.redirectUrl;
        return;
      }
      setStatusMessage(
        result.status === "waitlisted"
          ? isZh
            ? "名额已满，已为您加入候补名单。"
            : "Added to waitlist."
          : result.status === "confirmed"
            ? isZh
              ? "报名已确认！可在“我的报名”查看。"
              : "Confirmed! View in My Enrollments."
            : isZh
              ? "名额已预留，请前往“我的报名”完成模拟支付。"
              : "Spot held! Complete payment in My Enrollments.",
      );
      router.refresh();
    });
  }

  return (
    <form action={handleEnroll} className="mt-3 space-y-2">
      <input type="hidden" name="occurrence_id" value={occurrenceId} />
      <div className="flex flex-wrap gap-2">
        {childrenOptions.length > 0 ? (
          <select
            name="child_id"
            className="border-border bg-surface min-h-9 rounded-md border px-2 text-xs"
            defaultValue=""
          >
            <option value="">{isZh ? "选择孩子（可选）" : "Child (optional)"}</option>
            {childrenOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.display_name}
              </option>
            ))}
          </select>
        ) : null}
        <Input
          name="quantity"
          type="number"
          min={1}
          max={10}
          defaultValue={1}
          className="h-9 w-16 text-xs"
          aria-label={isZh ? "报名人数" : "Quantity"}
        />
        <Button type="submit" disabled={isPending}>
          {isPending
            ? isZh
              ? "提交中..."
              : "Booking..."
            : isZh
              ? "立即报名"
              : "Enroll"}
        </Button>
      </div>
      {statusMessage ? (
        <p className="text-accent text-xs font-medium" role="status">
          {statusMessage}
        </p>
      ) : null}
    </form>
  );
}
