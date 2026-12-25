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

  function handleSubmit(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const res = await submitInquiryAction(formData);
      if (!res.ok) {
        setFeedback(
          isZh ? "发送失败，请填写主题和内容。" : "Please enter a subject and message.",
        );
        return;
      }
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
      action={handleSubmit}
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
          placeholder={isZh ? "例如：适合 6 岁孩子试听吗？" : "e.g., Trial class availability for age 6?"}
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
        {isPending ? (isZh ? "发送中..." : "Sending...") : isZh ? "发送咨询" : "Send Inquiry"}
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

  return (
    <form
      action={(formData) => {
        startTransition(async () => {
          await replyInquiryAction(formData);
          router.refresh();
        });
      }}
      className="mt-3 space-y-2"
    >
      <input type="hidden" name="inquiry_id" value={inquiryId} />
      <input type="hidden" name="provider_id" value={providerId} />
      <textarea
        name="reply_message"
        required
        rows={2}
        maxLength={2000}
        placeholder={isZh ? "输入回复内容..." : "Write a reply..."}
        className="border-border bg-surface w-full rounded-md border px-3 py-2 text-sm"
      />
      <Button type="submit" disabled={isPending}>
        {isPending ? (isZh ? "发送中..." : "Sending...") : isZh ? "回复家长" : "Reply"}
      </Button>
    </form>
  );
}
