"use server";

import { revalidatePath } from "next/cache";
import { parseProgramPayload } from "./types";
import {
  createProviderProgram,
  recordProgramAuditEvent,
  setProviderProgramStatus,
  updateProviderProgram,
} from "./server";
import type { ProgramStatus } from "./types";

export async function createProgram(providerId: string, formData: FormData) {
  const payload = parseProgramPayload(formData);
  if (!payload) {
    await recordProgramAuditEvent(null, "invalid", "invalid_program_payload");
    return { status: "invalid" as const };
  }
  const result = await createProviderProgram(providerId, payload);
  if (result.status === "success") revalidatePath(`/provider/${providerId}`);
  return result;
}

export async function updateProgram(
  id: string,
  providerId: string,
  expected: string,
  formData: FormData,
) {
  const payload = parseProgramPayload(formData);
  if (!payload) {
    await recordProgramAuditEvent(id, "invalid", "invalid_program_payload");
    return { status: "invalid" as const };
  }
  const result = await updateProviderProgram(id, payload, expected);
  if (result.status === "success") revalidatePath(`/provider/${providerId}`);
  return result;
}

export async function changeProgramStatus(
  id: string,
  providerId: string,
  expected: string,
  status: ProgramStatus,
) {
  const result = await setProviderProgramStatus(id, status, expected);
  if (result.status === "success") revalidatePath(`/provider/${providerId}`);
  return result;
}
