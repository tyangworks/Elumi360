"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  cancelEnrollmentAction,
  startMockConnectOnboardingAction,
} from "../actions";

export function EnrollmentActions({
  enrollmentId,
  status,
  locale,
}: {
  enrollmentId: string;

  status: string;
  locale: string;
}) {
  const isZh = locale === "zh";
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [confirming, setConfirming] = useState(false);
  if (status === "cancelled" || status === "refunded") return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        disabled={isPending}
        onClick={() => {
          if (!confirming) {
            setConfirming(true);
            return;
          }
          setError(null);
          startTransition(async () => {
            const res = await cancelEnrollmentAction(enrollmentId).catch(
              () => ({ ok: false }),
            );
            if (!res.ok)
              setError(
                "error" in res && res.error === "policy"
                  ? isZh
                    ? "已签到或超过取消期限，请联系机构。"
                    : "Attendance recorded or cancellation closed. Contact the provider."
                  : isZh
                    ? "取消失败"
                    : "Cancel failed",
              );
            router.refresh();
          });
        }}
      >
        {confirming
          ? isZh
            ? "确认取消报名"
            : "Confirm cancellation"
          : isZh
            ? "取消报名"
            : "Cancel"}
      </Button>
      {confirming ? (
        <Button
          variant="ghost"
          disabled={isPending}
          onClick={() => setConfirming(false)}
        >
          {isZh ? "保留报名" : "Keep enrollment"}
        </Button>
      ) : null}
      {error ? (
        <span role="alert" className="text-danger text-xs">
          {error}
        </span>
      ) : null}
    </div>
  );
}

export function ConnectOnboardingButton({
  providerId,
  locale,
}: {
  providerId: string;
  locale: string;
}) {
  const isZh = locale === "zh";
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      disabled={isPending}
      onClick={() => {
        startTransition(async () => {
          await startMockConnectOnboardingAction(providerId);
          router.refresh();
        });
      }}
    >
      {isPending
        ? isZh
          ? "开通中..."
          : "Activating..."
        : isZh
          ? "开通 Stripe Connect 收款（模拟模式）"
          : "Activate Stripe Connect (Mock Mode)"}
    </Button>
  );
}
