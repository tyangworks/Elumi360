import { z } from "zod";

export type InquiryStatus = "open" | "replied" | "closed";

export type ProviderInquiry = Readonly<{
  id: string;
  provider_id: string;
  program_id: string | null;
  family_profile_id: string;
  subject: string;
  message: string;
  reply_message: string | null;
  replied_by_profile_id: string | null;
  replied_at: string | null;
  status: InquiryStatus;
  created_at: string;
  updated_at: string;
  provider_name?: string;
  provider_slug?: string;
}>;

export type NotificationItem = Readonly<{
  id: string;
  profile_id: string;
  type: string;
  title_en: string;
  title_zh: string;
  body_en: string;
  body_zh: string;
  href: string | null;
  read_at: string | null;
  created_at: string;
}>;

export const createInquirySchema = z.object({
  provider_id: z.string().uuid(),
  program_id: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  subject: z.string().trim().min(1).max(160),
  message: z.string().trim().min(1).max(2000),
});

export const replyInquirySchema = z.object({
  inquiry_id: z.string().uuid(),
  provider_id: z.string().uuid(),
  reply_message: z.string().trim().min(1).max(2000),
});
