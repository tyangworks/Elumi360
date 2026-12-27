"use server";
import { revalidatePath } from "next/cache";
import {
  createProviderOccurrence,
  recordOccurrenceAuditEvent,
  setProviderOccurrenceStatus,
  updateProviderOccurrence,
} from "./server";
import { parseOccurrencePayload } from "./types";
import type { OccurrenceStatus } from "./types";

export async function createOccurrence(
  sessionId: string,
  providerId: string,
  formData: FormData,
) {
  const payload = parseOccurrencePayload(formData);
  if (!payload) {
    await recordOccurrenceAuditEvent(
      providerId,
      null,
      "invalid",
      "invalid_occurrence_payload",
    );
    return { status: "invalid" as const };
  }
  const result = await createProviderOccurrence(sessionId, providerId, payload);
  if (result.status === "success")
    revalidatePath(`/provider/${providerId}`, "layout");
  return result;
}
export async function updateOccurrence(
  id: string,
  providerId: string,
  expected: string,
  formData: FormData,
) {
  const payload = parseOccurrencePayload(formData);
  if (!payload) {
    await recordOccurrenceAuditEvent(
      providerId,
      id,
      "invalid",
      "invalid_occurrence_payload",
    );
    return { status: "invalid" as const };
  }
  const result = await updateProviderOccurrence(
    id,
    providerId,
    payload,
    expected,
  );
  if (result.status === "success")
    revalidatePath(`/provider/${providerId}`, "layout");
  return result;
}
export async function changeOccurrenceStatus(
  id: string,
  providerId: string,
  expected: string,
  status: OccurrenceStatus,
  reason: string | null,
) {
  const result = await setProviderOccurrenceStatus(
    id,
    providerId,
    status,
    reason,
    expected,
  );
  if (result.status === "success")
    revalidatePath(`/provider/${providerId}`, "layout");
  return result;
}
