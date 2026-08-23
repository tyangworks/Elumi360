"use server";

import { revalidatePath } from "next/cache";
import { parseLocationPayload } from "./types";
import {
  createProviderLocation,
  recordLocationAuditEvent,
  setProviderLocationStatus,
  setAdminLocationStatus,
  updateProviderLocation,
} from "./server";
import type { LocationStatus } from "./types";

export async function createLocation(providerId: string, formData: FormData) {
  const payload = parseLocationPayload(formData);
  if (!payload) {
    await recordLocationAuditEvent(null, "invalid", "invalid_location_payload");
    return { status: "invalid" as const };
  }
  const result = await createProviderLocation(providerId, payload);
  if (result.status === "success") {
    revalidatePath(`/provider/${providerId}`);
    revalidatePath(`/providers`);
  }
  return result;
}

export async function updateLocation(
  id: string,
  providerId: string,
  expected: string,
  formData: FormData,
) {
  const payload = parseLocationPayload(formData);
  if (!payload) {
    await recordLocationAuditEvent(id, "invalid", "invalid_location_payload");
    return { status: "invalid" as const };
  }
  const result = await updateProviderLocation(id, payload, expected);
  if (result.status === "success") {
    revalidatePath(`/provider/${providerId}`);
    revalidatePath(`/providers`);
  }
  return result;
}

export async function changeLocationStatus(
  id: string,
  providerId: string,
  expected: string,
  status: LocationStatus,
) {
  const result = await setProviderLocationStatus(id, status, expected);
  if (result.status === "success") {
    revalidatePath(`/provider/${providerId}`);
    revalidatePath(`/providers`);
  }
  return result;
}

export async function changeAdminLocationStatus(
  id: string,
  providerId: string,
  expected: string,
  status: LocationStatus,
) {
  const result = await setAdminLocationStatus(id, status, expected);
  if (result.status === "success")
    revalidatePath(`/admin/providers/${providerId}`);
  return result;
}
