import { hasCurrentPlatformRole } from "./has-current-platform-role";

export async function getCurrentAdminForNavigation(): Promise<boolean> {
  try {
    return await hasCurrentPlatformRole("admin");
  } catch {
    return false;
  }
}
