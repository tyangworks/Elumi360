"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { toggleFavoriteAction } from "../actions";

export function FavoriteButton({
  providerId,
  providerSlug,
  initialFavorited,
  locale,
}: {
  providerId: string;
  providerSlug: string;
  initialFavorited: boolean;
  locale: string;
}) {
  const isZh = locale === "zh";
  const [favorited, setFavorited] = useState(initialFavorited);
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant={favorited ? "default" : "outline"}
      disabled={isPending}
      onClick={() => {
        startTransition(async () => {
          const result = await toggleFavoriteAction(providerId, providerSlug);
          if (result.ok) setFavorited(result.favorited);
        });
      }}
    >
      {favorited
        ? isZh
          ? "★ 已收藏"
          : "★ Saved"
        : isZh
          ? "☆ 收藏机构"
          : "☆ Save"}
    </Button>
  );
}
