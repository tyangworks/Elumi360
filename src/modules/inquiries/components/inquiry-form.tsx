"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { replyInquiryAction, submitInquiryAction } from "../actions";

export function InquiryForm({
  providerId,
  locale,
}: {
  providerId: string;
  locale: string;
}) {
  const isZh = locale === "zh";
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);

  function handleSubmit(form: HTMLFormElement) {
    const formData = new FormData(form);
    setFeedback(null);
    startTransition(async () => {
      const res = await submitInquiryAction(formData).catch(() => ({
        ok: false,
      }));
      if (!res.ok) {
        setFeedback(
          isZh
            ? "发送失败，请检查输入和网络后重试。"
            : "Could not send. Check your entries and connection, then retry.",
        );
        return;
      }
      form.reset();
      setFeedback(
        isZh
          ? "咨询已发送！可在“我的咨询”查看回复。"
          : "Inquiry sent! Track replies in My Inquiries.",
      );
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        handleSubmit(event.currentTarget);
      }}
      className="border-border bg-surface space-y-3 rounded-xl border p-4"
    >
      <input type="hidden" name="provider_id" value={providerId} />
      <div className="space-y-1">
        <Label htmlFor="inquiry-subject">{isZh ? "咨询主题" : "Subject"}</Label>
        <Input
          id="inquiry-subject"
          name="subject"
          required
          maxLength={160}
          placeholder={
            isZh
              ? "例如：适合 6 岁孩子试听吗？"
              : "e.g., Trial class availability for age 6?"
          }
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="inquiry-message">{isZh ? "咨询内容" : "Message"}</Label>
        <textarea
          id="inquiry-message"
          name="message"
          required
          rows={3}
          maxLength={2000}
          className="border-border bg-surface w-full rounded-md border px-3 py-2 text-sm"
        />
      </div>
      {feedback ? (
        <p className="text-accent text-xs font-medium" role="status">
          {feedback}
        </p>
      ) : null}
      <Button type="submit" disabled={isPending}>
        {isPending
          ? isZh
            ? "发送中..."
            : "Sending..."
          : isZh
            ? "发送咨询"
            : "Send Inquiry"}
      </Button>
    </form>
  );
}

export function InquiryReplyForm({
  inquiryId,
  providerId,
  locale,
}: {
  inquiryId: string;
  providerId: string;
  locale: string;
}) {
  const isZh = locale === "zh";
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const formData = new FormData(form);
        setFailed(false);
        startTransition(async () => {
          const result = await replyInquiryAction(formData).catch(() => ({
            ok: false,
          }));
          if (!result.ok) {
            setFailed(true);
            return;
          }
          form.reset();
          router.refresh();
        });
      }}
      className="mt-3 space-y-2"
    >
      <input type="hidden" name="inquiry_id" value={inquiryId} />
      <input type="hidden" name="provider_id" value={providerId} />
      <textarea
        name="reply_message"
        aria-label={isZh ? "回复内容" : "Reply message"}
        readOnly={isPending}
        required
        rows={2}
        maxLength={2000}
        placeholder={isZh ? "输入回复内容..." : "Write a reply..."}
        className="border-border bg-surface w-full rounded-md border px-3 py-2 text-sm"
      />
      {failed ? (
        <p role="alert">
          {isZh ? "回复未发送，请重试。" : "Reply was not sent. Please retry."}
        </p>
      ) : null}
      <Button type="submit" disabled={isPending}>
        {isPending
          ? isZh
            ? "发送中..."
            : "Sending..."
          : isZh
            ? "回复家长"
            : "Reply"}
      </Button>
    </form>
  );
}
