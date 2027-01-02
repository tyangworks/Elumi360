"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  addFamilyChildAction,
  deleteFamilyChildAction,
  updateFamilyChildAction,
} from "../actions";
import { currentBirthYear, type FamilyChild } from "../types";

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
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  function handleAdd(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const result = await addFamilyChildAction(formData);
      if (!result.ok) {
        setFeedback(
          isZh
            ? "请检查孩子姓名和出生年份。"
            : "Please check the child name and birth year.",
        );
        return;
      }
      setFeedback(isZh ? "已添加孩子档案。" : "Child profile added.");
      router.refresh();
    });
  }

  function handleUpdate(childId: string, formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const result = await updateFamilyChildAction(childId, formData);
      if (!result.ok) {
        setFeedback(
          isZh
            ? "保存失败，请检查孩子姓名和出生年份。"
            : "Could not save changes. Check name and birth year.",
        );
        return;
      }
      setEditingId(null);
      setFeedback(isZh ? "已更新孩子档案。" : "Child profile updated.");
      router.refresh();
    });
  }

  function handleDelete(id: string) {
    setFeedback(null);
    startTransition(async () => {
      const result = await deleteFamilyChildAction(id);
      if (!result.ok) {
        setConfirmDeleteId(null);
        setFeedback(
          isZh
            ? "无法删除，请检查是否已有报名记录。"
            : "Could not remove. Check for linked bookings.",
        );
        return;
      }
      setConfirmDeleteId(null);
      setFeedback(isZh ? "已删除孩子档案。" : "Child profile removed.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {childrenList.length === 0 ? (
        <p className="dashboard-card text-muted p-5 text-sm">
          {isZh
            ? "尚未添加孩子档案。添加后报名课程时可快速选择。"
            : "No child profiles yet. Add one for faster enrollment."}
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {childrenList.map((child) => {
            const isEditing = editingId === child.id;
            const isConfirmingDelete = confirmDeleteId === child.id;

            return (
              <li
                key={child.id}
                className="dashboard-card flex flex-col gap-3 p-5"
              >
                {isEditing ? (
                  <form
                    action={(fd) => handleUpdate(child.id, fd)}
                    className="space-y-3"
                  >
                    <div className="space-y-1">
                      <Label htmlFor={`edit-name-${child.id}`}>
                        {isZh ? "姓名 / 昵称" : "Name"}
                      </Label>
                      <Input
                        id={`edit-name-${child.id}`}
                        name="display_name"
                        defaultValue={child.display_name}
                        required
                        maxLength={80}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`edit-year-${child.id}`}>
                        {isZh ? "出生年份" : "Birth Year"}
                      </Label>
                      <Input
                        id={`edit-year-${child.id}`}
                        name="birth_year"
                        type="number"
                        min={1990}
                        max={currentBirthYear()}
                        defaultValue={child.birth_year ?? ""}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`edit-notes-${child.id}`}>
                        {isZh ? "过敏/备注" : "Allergies / Notes"}
                      </Label>
                      <Input
                        id={`edit-notes-${child.id}`}
                        name="allergies_notes"
                        defaultValue={child.allergies_notes ?? ""}
                        maxLength={500}
                      />
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label htmlFor={`edit-ec-name-${child.id}`}>
                          {isZh ? "紧急联系人" : "Emergency Contact"}
                        </Label>
                        <Input
                          id={`edit-ec-name-${child.id}`}
                          name="emergency_contact_name"
                          defaultValue={child.emergency_contact_name ?? ""}
                          maxLength={100}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`edit-ec-phone-${child.id}`}>
                          {isZh ? "联系电话" : "Phone"}
                        </Label>
                        <Input
                          id={`edit-ec-phone-${child.id}`}
                          name="emergency_contact_phone"
                          defaultValue={child.emergency_contact_phone ?? ""}
                          maxLength={40}
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button type="submit" disabled={isPending}>
                        {isPending
                          ? isZh
                            ? "保存中..."
                            : "Saving..."
                          : isZh
                            ? "保存修改"
                            : "Save"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isPending}
                        onClick={() => setEditingId(null)}
                      >
                        {isZh ? "取消" : "Cancel"}
                      </Button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="bg-accent-soft text-accent grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold">
                          {child.display_name.slice(0, 1).toUpperCase()}
                        </span>
                        <div>
                          <h3 className="font-bold">{child.display_name}</h3>
                          {child.birth_year ? (
                            <p className="text-muted text-xs">
                              {isZh
                                ? `${child.birth_year} 年出生`
                                : `Born ${child.birth_year}`}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {child.allergies_notes ? (
                      <p className="text-muted text-sm">
                        {isZh
                          ? `备注：${child.allergies_notes}`
                          : `Notes: ${child.allergies_notes}`}
                      </p>
                    ) : null}

                    {child.emergency_contact_name ? (
                      <p className="text-muted text-xs">
                        {isZh ? "紧急联系人：" : "Emergency: "}
                        {child.emergency_contact_name}
                        {child.emergency_contact_phone
                          ? ` · ${child.emergency_contact_phone}`
                          : ""}
                      </p>
                    ) : null}

                    <div className="border-border mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => {
                          setConfirmDeleteId(null);
                          setEditingId(child.id);
                        }}
                        className="border-border bg-surface text-foreground hover:bg-surface-muted inline-flex min-h-8 items-center rounded-lg border px-3 text-xs font-semibold"
                      >
                        {isZh ? "编辑资料" : "Edit"}
                      </button>

                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-2">
                          <span className="text-danger text-xs font-medium">
                            {isZh ? "确定删除？" : "Delete?"}
                          </span>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleDelete(child.id)}
                            className="bg-danger rounded-md px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            {isZh ? "确认" : "Confirm"}
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-muted hover:text-foreground px-1.5 py-1 text-xs"
                          >
                            {isZh ? "取消" : "Cancel"}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => {
                            setEditingId(null);
                            setConfirmDeleteId(child.id);
                          }}
                          className="text-muted hover:text-danger px-2 py-1 text-xs font-medium"
                        >
                          {isZh ? "删除" : "Delete"}
                        </button>
                      )}
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {feedback ? (
        <p className="text-accent text-sm font-medium" role="status">
          {feedback}
        </p>
      ) : null}

      <form action={handleAdd} className="dashboard-card space-y-4 p-5">
        <h3 className="font-bold">
          {isZh ? "添加孩子档案" : "Add Child Profile"}
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="child-name">{isZh ? "姓名 / 昵称" : "Name"}</Label>
            <Input
              id="child-name"
              name="display_name"
              required
              maxLength={80}
            />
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
              max={currentBirthYear()}
              placeholder="2018"
            />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="child-allergies">
              {isZh
                ? "过敏或特别说明（可选）"
                : "Allergies or notes (optional)"}
            </Label>
            <Input
              id="child-allergies"
              name="allergies_notes"
              maxLength={500}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="child-ec-name">
              {isZh ? "紧急联系人" : "Emergency Contact"}
            </Label>
            <Input
              id="child-ec-name"
              name="emergency_contact_name"
              maxLength={100}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="child-ec-phone">
              {isZh ? "联系电话" : "Emergency Phone"}
            </Label>
            <Input
              id="child-ec-phone"
              name="emergency_contact_phone"
              maxLength={40}
            />
          </div>
        </div>
        <Button type="submit" disabled={isPending}>
          {isPending
            ? isZh
              ? "保存中..."
              : "Saving..."
            : isZh
              ? "保存孩子档案"
              : "Save Child Profile"}
        </Button>
      </form>
    </div>
  );
}
