import type { Database } from "@/types/database.types";

export type PlatformRole = Database["public"]["Enums"]["platform_role"];

export function parsePlatformRole(value: unknown): PlatformRole {
  if (value === "admin") return value;
  throw new Error("Invalid platform role.");
}
