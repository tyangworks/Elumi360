import { beforeEach, expect, it, vi } from "vitest";
import { replyInquiryAction, markNotificationReadAction } from "./actions";

const db = vi.hoisted(() => ({
  from: vi.fn().mockReturnThis(),
  update: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  select: vi.fn().mockReturnThis(),
  maybeSingle: vi.fn(),
  refresh: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: db.refresh }));
vi.mock("@/modules/auth/server", () => ({
  requireVerifiedAuthClaims: async () => ({ sub: "family" }),
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => db,
}));
const provider = "de476524-4f0d-4b08-8209-7119cf4d3455";
const id = "47876fc3-5eeb-4f72-b1c2-e851d6c5de01";
function reply() {
  const form = new FormData();
  form.set("provider_id", provider);
  form.set("inquiry_id", id);
  form.set("reply_message", "Please visit the office.");
  return replyInquiryAction(form);
}
beforeEach(() => {
  vi.clearAllMocks();
});
it("does not report an invisible or missing row as updated", async () => {
  db.maybeSingle.mockResolvedValue({ data: null, error: null });
  expect(await reply()).toEqual({ ok: false, error: "reply_failed" });
  expect(db.eq).toHaveBeenCalledWith("provider_id", provider);
  expect(await markNotificationReadAction(id)).toEqual({ ok: false });
  expect(db.eq).toHaveBeenCalledWith("profile_id", "family");
  expect(db.refresh).not.toHaveBeenCalled();
});
it("refreshes both sides after a persisted reply", async () => {
  db.maybeSingle.mockResolvedValue({ data: { id }, error: null });
  expect(await reply()).toEqual({ ok: true });
  expect(db.refresh).toHaveBeenCalledWith("/account/inquiries");
  expect(db.refresh).toHaveBeenCalledWith(`/provider/${provider}/inquiries`);
});
