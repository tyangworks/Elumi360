import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const assert = (ok, msg) => {
  if (!ok) throw new Error(msg);
};
const env = Object.fromEntries(
  (await readFile(".env.local", "utf8"))
    .split(/\r?\n/u)
    .map((line) =>
      line.match(
        /^(NEXT_PUBLIC_SUPABASE_URL|NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)=(.*)$/u,
      ),
    )
    .filter(Boolean)
    .map((m) => [m[1], m[2]]),
);
const make = () =>
  createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
const owner = make();
const other = make();
const admin = make();
const suffix = Date.now();
async function signup(c, name) {
  const r = await c.auth.signUp({
    email: `program-${name}-${suffix}@example.com`,
    password: "LocalProgramPassphrase 123!",
  });
  assert(!r.error && r.data.session, `${name} sign-up failed`);
}
await signup(owner, "owner");
await signup(other, "other");
const adminSignup = await admin.auth.signUp({
  email: `program-admin-${suffix}@example.com`,
  password: "LocalProgramAdminPassphrase 123!",
});
assert(!adminSignup.error && adminSignup.data.user, "Admin sign-up failed");
await promisify(execFile)(process.execPath, [
  "node_modules/supabase/dist/supabase.js",
  "db",
  "query",
  "--local",
  `insert into public.platform_role_assignments (profile_id, role) values ('${adminSignup.data.user.id}', 'admin');`,
]);
const categories = await make()
  .from("activity_categories")
  .select("id")
  .eq("status", "active")
  .limit(1);
assert(!categories.error && categories.data?.[0], "No active category fixture");
const provider = await owner.rpc("provider_create_for_owner", {
  p_payload: { slug: `program-${suffix}`, name: "Program Fixture" },
});
assert(!provider.error && provider.data, "Provider fixture failed");
const payload = {
  activity_category_id: categories.data[0].id,
  slug: "intro-program",
  title_en: "Intro Program",
  title_zh: "入门项目",
  location_ids: [],
};
const created = await owner.rpc("provider_create_program", {
  p_provider_id: provider.data,
  p_payload: payload,
});
assert(!created.error && created.data, "Member could not create Program");
const relations = await owner
  .from("program_locations")
  .select("program_id,location_id")
  .eq("program_id", created.data);
assert(
  !relations.error && Array.isArray(relations.data),
  `Member relation read failed: ${relations.error?.message ?? "unknown"}`,
);
const denied = await other.rpc("provider_create_program", {
  p_provider_id: provider.data,
  p_payload: { ...payload, slug: "denied-program" },
});
assert(
  denied.error?.code === "42501",
  "Non-member Program mutation was accepted",
);
const unauthorizedAdminRead = await other.rpc("admin_list_programs", {
  p_provider_id: provider.data,
});
assert(
  !unauthorizedAdminRead.error && unauthorizedAdminRead.data?.length === 0,
  "Non-admin Program inspection was exposed",
);
const listed = await owner.rpc("provider_list_programs", {
  p_provider_id: provider.data,
});
assert(
  !listed.error && listed.data?.length === 1,
  "Member could not list Program",
);
const publicRows = await make().rpc("public_list_programs", {
  p_provider_id: provider.data,
});
assert(
  !publicRows.error && publicRows.data?.length === 0,
  "Draft Program was publicly visible",
);
const audit = await admin.rpc("get_admin_audit_events", {
  p_target_type: "program",
  p_limit: 20,
});
assert(
  !audit.error && audit.data?.some((event) => event.target_id === created.data),
  "Program success audit was not recorded",
);
console.log("Programs RLS and draft visibility regression passed.");
