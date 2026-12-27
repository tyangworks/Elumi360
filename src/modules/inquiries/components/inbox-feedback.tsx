"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ErrorState } from "@/components/shared/status";
import { Button } from "@/components/ui/button";
import { markNotificationReadAction } from "../actions";

export function InboxError({ locale }: { locale: string }) {
  const router = useRouter();
  const zh = locale === "zh";
  return (
    <ErrorState
      title={zh ? "加载失败，请重试。" : "Could not load this list."}
      retryLabel={zh ? "重试" : "Try again"}
      onRetry={() => router.refresh()}
    />
  );
}

export function MarkRead({ id, locale }: { id: string; locale: string }) {
  const zh = locale === "zh";
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  return (
    <div>
      <Button
        type="button"
        variant="outline"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setFailed(false);
            const result = await markNotificationReadAction(id).catch(() => ({
              ok: false,
            }));
            setFailed(!result.ok);
          })
        }
      >
        {zh ? "标为已读" : "Mark read"}
      </Button>
      {failed ? (
        <p role="alert">
          {zh ? "标记失败，请重试。" : "Could not mark as read. Try again."}
        </p>
      ) : null}
    </div>
  );
}
