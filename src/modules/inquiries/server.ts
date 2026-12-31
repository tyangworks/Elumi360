import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import type { NotificationItem, ProviderInquiry } from "./types";

export async function getFamilyInquiries(): Promise<{
  inquiries: readonly ProviderInquiry[];
  error: boolean;
}> {
  const claims = await getVerifiedAuthClaims();
  if (!claims) return { inquiries: [], error: false };
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await (client as unknown as InquiryQueryClient)
      .from("provider_inquiries")
      .select(
        "id,provider_id,program_id,family_profile_id,subject,message,reply_message,replied_by_profile_id,replied_at,status,created_at,updated_at,providers(name,slug)",
      )
      .eq("family_profile_id", claims.sub)
      .order("created_at", { ascending: false });
    if (error) return { inquiries: [], error: true };
    const inquiries = ((data ?? []) as RawInquiry[]).map((row) => ({
      ...row,
      status: row.status as ProviderInquiry["status"],
      provider_name: row.providers?.name,
      provider_slug: row.providers?.slug,
    }));
    return { inquiries, error: false };
  } catch {
    return { inquiries: [], error: true };
  }
}

export async function getProviderInquiries(providerId: string): Promise<{
  inquiries: readonly ProviderInquiry[];
  error: boolean;
}> {
  const claims = await getVerifiedAuthClaims();
  if (!claims) return { inquiries: [], error: false };
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await (client as unknown as InquiryQueryClient)
      .from("provider_inquiries")
      .select(
        "id,provider_id,program_id,family_profile_id,subject,message,reply_message,replied_by_profile_id,replied_at,status,created_at,updated_at",
      )
      .eq("provider_id", providerId)
      .order("created_at", { ascending: false });
    if (error) return { inquiries: [], error: true };
    return { inquiries: (data ?? []) as ProviderInquiry[], error: false };
  } catch {
    return { inquiries: [], error: true };
  }
}

export async function getNotifications(
  unread = false,
  cursor?: string,
  countOnly = false,
): Promise<{
  notifications: readonly NotificationItem[];
  unreadCount: number;
  error: boolean;
}> {
  const claims = await getVerifiedAuthClaims();
  if (!claims) return { notifications: [], unreadCount: 0, error: false };
  try {
    const client = await createSupabaseServerClient();
    const countRequest = client
      .from("notifications")
      .select("id", { head: true, count: "exact" })
      .eq("profile_id", claims.sub)
      .is("read_at", null);
    let query = client
      .from("notifications")
      .select("*")
      .eq("profile_id", claims.sub);
    if (unread) query = query.is("read_at", null);
    if (
      cursor &&
      /^\d{4}-\d\d-\d\dT[0-9:.+Z-]{8,32}~[a-f0-9-]{36}$/.test(cursor)
    ) {
      const [at, id] = cursor.split("~");
      query = query.or(
        "created_at.lt." +
          at +
          ",and(created_at.eq." +
          at +
          ",id.lt." +
          id +
          ")",
      );
    }
    const [count, page] = await Promise.all([
      countRequest,
      countOnly
        ? null
        : query
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .limit(21),
    ]);
    return {
      notifications: page?.data ?? [],
      unreadCount: count.count ?? 0,
      error: !!(count.error || page?.error),
    };
  } catch {
    return { notifications: [], unreadCount: 0, error: true };
  }
}

type RawInquiry = Omit<
  ProviderInquiry,
  "status" | "provider_name" | "provider_slug"
> & {
  status: string;
  providers?: { name?: string; slug?: string } | null;
};

type InquiryQueryClient = {
  from: (table: string) => {
    select: (cols: string) => {
      eq: (
        col: string,
        val: string,
      ) => {
        order: (
          col: string,
          opts: { ascending: boolean },
        ) => Promise<{ data: unknown; error: unknown }>;
      };
    };
  };
};
