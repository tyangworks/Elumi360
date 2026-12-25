"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  cancelEnrollmentAction,
  confirmMockPaymentAction,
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

  if (status === "cancelled" || status === "refunded") return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status === "pending_payment" ? (
        <Button
          type="button"
          disabled={isPending}
          onClick={() => {
            setError(null);
            startTransition(async () => {
              const res = await confirmMockPaymentAction(enrollmentId);
              if (!res.ok) setError(isZh ? "支付确认失败" : "Payment failed");
              router.refresh();
            });
          }}
        >
          {isZh ? "确认模拟支付 (CAD)" : "Pay Now (Mock CAD)"}
        </Button>
      ) : null}
      <Button
        type="button"
        variant="outline"
        disabled={isPending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const res = await cancelEnrollmentAction(enrollmentId);
            if (!res.ok) setError(isZh ? "取消失败" : "Cancel failed");
            router.refresh();
          });
        }}
      >
        {isZh ? "取消报名" : "Cancel"}
      </Button>
      {error ? <span className="text-danger text-xs">{error}</span> : null}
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
