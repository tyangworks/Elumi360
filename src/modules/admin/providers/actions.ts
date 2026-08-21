"use server";

import { revalidatePath } from "next/cache";
import {
  createAdminProvider,
  setAdminProviderStatus,
  updateAdminProvider,
} from "./server";
import {
  parseAdminProviderPayload,
  type AdminProviderActionState,
} from "./types";

function state(status: string): AdminProviderActionState {
  return {
    status:
      status === "success" ||
      status === "invalid" ||
      status === "forbidden" ||
      status === "conflict"
        ? status
        : "error",
  } as AdminProviderActionState;
}
export async function createProvider(
  payload: unknown,
): Promise<AdminProviderActionState> {
  const parsed = parseAdminProviderPayload(payload);
  if (!parsed.ok) return { status: "invalid" };
  const result = state((await createAdminProvider(parsed.payload)).status);
  if (result.status === "success") revalidatePath("/admin");
  return result;
}
export async function updateProvider(
  id: unknown,
  payload: unknown,
  expectedUpdatedAt: unknown,
): Promise<AdminProviderActionState> {
  const parsed = parseAdminProviderPayload(payload);
  if (!parsed.ok) return { status: "invalid" };
  const result = state(
    (await updateAdminProvider(id, parsed.payload, expectedUpdatedAt)).status,
  );
  if (result.status === "success") {
    revalidatePath("/admin");
    revalidatePath("/providers");
  }
  return result;
}
export async function changeProviderStatus(
  id: unknown,
  status: unknown,
  expectedUpdatedAt: unknown,
): Promise<AdminProviderActionState> {
  const result = state(
    (await setAdminProviderStatus(id, status, expectedUpdatedAt)).status,
  );
  if (result.status === "success") {
    revalidatePath("/admin");
    revalidatePath("/providers");
  }
  return result;
}
