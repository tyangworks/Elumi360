"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addFamilyChildAction, deleteFamilyChildAction } from "../actions";
import type { FamilyChild } from "../types";

export function FamilyChildrenManager({
  childrenList,
  locale,
}: {
  childrenList: readonly FamilyChild[];
  locale: string;
}) {
  const isZh = locale === "zh";
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);

  function handleAdd(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const result = await addFamilyChildAction(formData);
      if (!result.ok) {
        setFeedback(
          isZh ? "请检查孩子姓名和出生年份。" : "Please check the child name and birth year.",
        );
        return;
      }
      setFeedback(isZh ? "已添加孩子档案。" : "Child profile added.");
      router.refresh();
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      await deleteFamilyChildAction(id);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {childrenList.length === 0 ? (
        <p className="text-muted text-sm">
          {isZh
            ? "尚未添加孩子档案。添加后报名课程时可快速选择。"
            : "No child profiles yet. Add one for faster enrollment."}
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {childrenList.map((child) => (
            <li
              key={child.id}
              className="border-border bg-surface flex flex-col justify-between gap-3 rounded-xl border p-4"
            >
              <div className="space-y-1">
                <h3 className="font-semibold">{child.display_name}</h3>
                {child.birth_year ? (
                  <p className="text-muted text-sm">
                    {isZh ? `出生年份：${child.birth_year}` : `Born ${child.birth_year}`}
                  </p>
                ) : null}
                {child.allergies_notes ? (
                  <p className="text-muted text-sm">
                    {isZh ? `过敏/备注：${child.allergies_notes}` : `Notes: ${child.allergies_notes}`}
                  </p>
                ) : null}
                {child.emergency_contact_name ? (
                  <p className="text-muted text-xs">
                    {isZh ? "紧急联系人：" : "Emergency: "}
                    {child.emergency_contact_name}
                    {child.emergency_contact_phone ? ` · ${child.emergency_contact_phone}` : ""}
                  </p>
                ) : null}
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                onClick={() => handleDelete(child.id)}
              >
                {isZh ? "删除" : "Remove"}
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form
        action={handleAdd}
        className="border-border bg-surface space-y-4 rounded-xl border p-5"
      >
        <h3 className="font-semibold">
          {isZh ? "添加孩子档案" : "Add Child Profile"}
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="child-name">{isZh ? "姓名 / 昵称" : "Name"}</Label>
            <Input id="child-name" name="display_name" required maxLength={80} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="child-birth-year">
              {isZh ? "出生年份（可选）" : "Birth Year (optional)"}
            </Label>
            <Input
              id="child-birth-year"
              name="birth_year"
              type="number"
              min={1990}
              max={2035}
              placeholder="2018"
            />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="child-allergies">
              {isZh ? "过敏或特别说明（可选）" : "Allergies or notes (optional)"}
            </Label>
            <Input id="child-allergies" name="allergies_notes" maxLength={500} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="child-ec-name">
              {isZh ? "紧急联系人" : "Emergency Contact"}
            </Label>
            <Input id="child-ec-name" name="emergency_contact_name" maxLength={100} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="child-ec-phone">
              {isZh ? "联系电话" : "Emergency Phone"}
            </Label>
            <Input id="child-ec-phone" name="emergency_contact_phone" maxLength={40} />
          </div>
        </div>
        {feedback ? (
          <p className="text-sm font-medium" role="status">
            {feedback}
          </p>
        ) : null}
        <Button type="submit" disabled={isPending}>
          {isPending ? (isZh ? "保存中..." : "Saving...") : isZh ? "保存孩子档案" : "Save Child Profile"}
        </Button>
      </form>
    </div>
  );
}
