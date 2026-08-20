import "server-only";

import { AppError } from "@/lib/errors";
import { getVerifiedAuthClaims } from "@/modules/auth/server";

import type { PlatformRole } from "../platform-role";
import { hasCurrentPlatformRole } from "./has-current-platform-role";

export async function requireCurrentPlatformRole(
  role: PlatformRole | unknown,
): Promise<void> {
  if (!(await getVerifiedAuthClaims())) {
    throw new AppError("unauthenticated", "Authentication is required.");
  }

  if (!(await hasCurrentPlatformRole(role))) {
    throw new AppError("forbidden", "The required platform role is missing.");
  }
}
