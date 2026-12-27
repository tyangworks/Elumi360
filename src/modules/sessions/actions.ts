"use server";
import { revalidatePath } from "next/cache";
import { parseSessionPayload } from "./types";
import {
  createProviderSession,
  recordSessionAuditEvent,
  setProviderSessionStatus,
  updateProviderSession,
} from "./server";
import type { SessionStatus } from "./types";
export async function createSession(
  programId: string,
  providerId: string,
  formData: FormData,
) {
  const p = parseSessionPayload(formData);
  if (!p) {
    await recordSessionAuditEvent(
      providerId,
      null,
      "invalid",
      "invalid_session_payload",
    );
    return { status: "invalid" as const };
  }
  const result = await createProviderSession(programId, providerId, p);
  if (result.status === "success")
    revalidatePath(`/provider/${providerId}`, "layout");
  return result;
}
export async function updateSession(
  id: string,
  providerId: string,
  expected: string,
  formData: FormData,
) {
  const p = parseSessionPayload(formData);
  if (!p) {
    await recordSessionAuditEvent(
      providerId,
      id,
      "invalid",
      "invalid_session_payload",
    );
    return { status: "invalid" as const };
  }
  const result = await updateProviderSession(id, providerId, p, expected);
  if (result.status === "success")
    revalidatePath(`/provider/${providerId}`, "layout");
  return result;
}
export async function changeSessionStatus(
  id: string,
  providerId: string,
  expected: string,
  status: SessionStatus,
) {
  const result = await setProviderSessionStatus(
    id,
    providerId,
    status,
    expected,
  );
  if (result.status === "success")
    revalidatePath(`/provider/${providerId}`, "layout");
  return result;
}
