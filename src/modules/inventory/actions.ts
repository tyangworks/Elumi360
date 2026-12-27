"use server";
import { revalidatePath } from "next/cache";
import {
  createProviderInventory,
  recordInventoryAuditEvent,
  updateProviderInventory,
} from "./server";
import { parseInventoryPayload } from "./types";

export async function createInventory(
  occurrenceId: string,
  providerId: string,
  formData: FormData,
) {
  const payload = parseInventoryPayload(formData);
  if (!payload) {
    await recordInventoryAuditEvent(
      providerId,
      null,
      "invalid",
      "invalid_inventory_payload",
    );
    return { status: "invalid" as const };
  }
  const result = await createProviderInventory(
    occurrenceId,
    providerId,
    payload,
  );
  if (result.status === "success")
    revalidatePath(`/provider/${providerId}`, "layout");
  return result;
}

export async function updateInventory(
  id: string,
  providerId: string,
  expected: string,
  formData: FormData,
) {
  const payload = parseInventoryPayload(formData);
  if (!payload) {
    await recordInventoryAuditEvent(
      providerId,
      id,
      "invalid",
      "invalid_inventory_payload",
    );
    return { status: "invalid" as const };
  }
  const result = await updateProviderInventory(
    id,
    providerId,
    payload,
    expected,
  );
  if (result.status === "success")
    revalidatePath(`/provider/${providerId}`, "layout");
  return result;
}
