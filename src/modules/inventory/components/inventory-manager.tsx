"use client";
import { useState, useTransition } from "react";
import type { Messages } from "@/lib/i18n/messages";
import type { InventoryRow } from "../types";
import type { OccurrenceRow } from "@/modules/occurrences/types";
import { createInventory, updateInventory } from "../actions";

type Props = {
  providerId: string;
  occurrences: readonly OccurrenceRow[];
  inventory: readonly InventoryRow[];
  locale: string;
  messages: Messages;
  error: boolean;
};

export function InventoryManager({
  providerId,
  occurrences,
  inventory,
  locale,
  messages,
  error,
}: Props) {
  const zh = locale === "zh";
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);
  const label = (en: string, cn: string) => (zh ? cn : en);
  const byOccurrence = new Map(
    inventory.map((item) => [item.occurrence_id, item]),
  );
  const submit = (occurrenceId: string, formData: FormData) => {
    setFeedback(null);
    startTransition(async () => {
      const result = await createInventory(occurrenceId, providerId, formData);
      setFeedback(
        result.status === "success"
          ? messages.providerLocationSaved
          : label("Inventory could not be saved.", "无法保存容量与名额。"),
      );
    });
  };
  return (
    <section
      className="border-border bg-surface rounded-2xl border p-5"
      aria-labelledby="provider-inventory-title"
    >
      <h2 id="provider-inventory-title" className="text-xl font-semibold">
        {label("Inventory & availability", "容量与名额")}
      </h2>
      <p className="text-muted mt-1 text-sm">
        {label(
          "Availability is derived from persisted Inventory only. This does not create booking or registration.",
          "可用量仅来自已保存的容量与名额。不创建预订或报名流程。",
        )}
      </p>
      {error ? (
        <p className="text-danger mt-3" role="alert">
          {label("Inventory could not be loaded.", "无法加载容量与名额。")}
        </p>
      ) : null}
      {feedback ? (
        <p className="text-muted mt-3" role="status">
          {feedback}
        </p>
      ) : null}
      <div className="mt-4 grid gap-4">
        {occurrences.map((occurrence) => {
          const item = byOccurrence.get(occurrence.id);
          return (
            <div
              className="border-border rounded-md border p-4"
              key={occurrence.id}
            >
              <h3 className="font-semibold">
                {new Date(occurrence.starts_at).toLocaleString(locale)} ·{" "}
                {occurrence.timezone}
              </h3>
              {item ? (
                <p className="mt-2 text-sm">
                  {label("Capacity", "总名额")}: {item.capacity} ·{" "}
                  {label("Remaining", "剩余")}:{" "}
                  {item.capacity -
                    item.held_count -
                    item.reserved_count -
                    item.confirmed_count}
                </p>
              ) : null}
              <form
                action={(formData) =>
                  item
                    ? startTransition(async () => {
                        const result = await updateInventory(
                          item.id,
                          providerId,
                          item.updated_at,
                          formData,
                        );
                        setFeedback(
                          result.status === "success"
                            ? messages.providerLocationSaved
                            : label(
                                "Inventory could not be saved.",
                                "无法保存容量与名额。",
                              ),
                        );
                      })
                    : submit(occurrence.id, formData)
                }
                className="mt-3 grid gap-2 sm:grid-cols-2"
              >
                <label className="grid gap-1 text-sm">
                  <span>{label("Capacity", "总容量")}</span>
                  <input
                    required
                    min="0"
                    type="number"
                    name="capacity"
                    defaultValue={item?.capacity ?? 0}
                    className="border-border rounded-md border p-2"
                  />
                </label>
                <p className="text-muted text-xs sm:col-span-2">
                  {label(
                    "Held, reserved, and confirmed counters are system-owned and cannot be edited here.",
                    "暂存、保留和已确认数量由系统维护，不能在此编辑。",
                  )}
                </p>
                <button
                  className="border-border rounded-md border px-3 py-2 text-sm underline sm:col-span-2"
                  type="submit"
                  disabled={pending}
                >
                  {item
                    ? label("Save Inventory", "保存容量与名额")
                    : label("Add Inventory", "添加容量与名额")}
                </button>
              </form>
            </div>
          );
        })}
      </div>
    </section>
  );
}
