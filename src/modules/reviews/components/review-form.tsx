"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { submitReviewAction } from "../actions";

export function ReviewForm({
  providerId,
  providerSlug,
  locale,
}: {
  providerId: string;
  providerSlug: string;
  locale: string;
}) {
  const isZh = locale === "zh";
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);

  function handleSubmit(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const res = await submitReviewAction(formData, providerSlug);
      if (!res.ok) {
        setFeedback(
          isZh
            ? "提交失败，请检查评分与评价内容。"
            : "Could not submit review.",
        );
        return;
      }
      setFeedback(isZh ? "感谢您的真实评价！" : "Thank you for your review!");
      router.refresh();
    });
  }

  return (
    <form
      action={handleSubmit}
      className="border-border bg-surface space-y-3 rounded-xl border p-4"
    >
      <input type="hidden" name="provider_id" value={providerId} />
      <h3 className="font-semibold">{isZh ? "撰写评价" : "Write a Review"}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="review-rating">
            {isZh ? "评分 (1-5)" : "Rating (1-5)"}
          </Label>
          <select
            id="review-rating"
            name="rating"
            required
            defaultValue=""
            className="border-border bg-surface min-h-10 w-full rounded-md border px-3 text-sm"
          >
            <option disabled value="">
              {isZh
                ? "请选择评分"
                : locale === "fr"
                  ? "Choisir une note"
                  : "Choose a rating"}
            </option>
            <option value="5">5 ★</option>
            <option value="4">4 ★</option>
            <option value="3">3 ★</option>
            <option value="2">2 ★</option>
            <option value="1">1 ★</option>
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="review-title">{isZh ? "标题" : "Title"}</Label>
          <Input id="review-title" name="title" required maxLength={120} />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="review-body">{isZh ? "评价内容" : "Review"}</Label>
        <textarea
          id="review-body"
          name="body"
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
            ? "发布中..."
            : "Posting..."
          : isZh
            ? "发布评价"
            : "Post Review"}
      </Button>
    </form>
  );
}
