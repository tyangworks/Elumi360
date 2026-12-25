import { z } from "zod";

export type InvitationStatus = "pending" | "accepted" | "revoked" | "expired";

export type ProviderInvitation = Readonly<{
  id: string;
  provider_id: string;
  email: string;
  role: "owner" | "staff";
  token: string;
  status: InvitationStatus;
  invited_by_profile_id: string;
  accepted_by_profile_id: string | null;
  expires_at: string;
  created_at: string;
  updated_at: string;
}>;

export const createInvitationSchema = z.object({
  provider_id: z.string().uuid(),
  email: z.string().trim().email().max(254),
  role: z.enum(["staff", "owner"]).default("staff"),
});
