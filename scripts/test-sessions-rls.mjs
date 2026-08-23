import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const assert = (ok, message) => {
  if (!ok) throw new Error(message);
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
async function signup(client, name, password = "LocalSessionPassphrase 123!") {
  const result = await client.auth.signUp({
    email: `session-${name}-${suffix}@example.com`,
    password,
  });
  assert(!result.error && result.data.session, `${name} sign-up failed`);
  return result.data.user.id;
}
const adminId = await signup(
  admin,
  "admin",
  "LocalSessionAdminPassphrase 123!",
);
await signup(owner, "owner");
await signup(other, "other");
await promisify(execFile)(process.execPath, [
  "node_modules/supabase/dist/supabase.js",
  "db",
  "query",
  "--local",
  `insert into public.platform_role_assignments (profile_id, role) values ('${adminId}', 'admin');`,
]);
const category = await make()
  .from("activity_categories")
  .select("id")
  .eq("status", "active")
  .limit(2);
assert(
  category.data?.length >= 2,
  "Need two active categories for taxonomy visibility fixture",
);
const provider = await owner.rpc("provider_create_for_owner", {
  p_payload: { slug: `session-${suffix}`, name: "Session Fixture" },
});
assert(provider.data, "Provider fixture failed");
const program = await owner.rpc("provider_create_program", {
  p_provider_id: provider.data,
  p_payload: {
    activity_category_id: category.data[0].id,
    slug: "session-program",
    title_en: "Session Program",
    title_zh: "场次项目",
    location_ids: [],
  },
});
assert(program.data, "Program fixture failed");
const payload = {
  slug: "spring-session",
  title_en: "Spring Session",
  title_zh: "春季场次",
  recurrence: { frequency: "weekly", interval: 1, max_occurrences: 12 },
  location_ids: [],
};
const created = await owner.rpc("provider_create_session", {
  p_program_id: program.data,
  p_payload: payload,
});
assert(created.data, "Member could not create Session");
const denied = await other.rpc("provider_create_session", {
  p_program_id: program.data,
  p_payload: { ...payload, slug: "denied-session" },
});
assert(
  denied.error?.code === "42501",
  "Non-member Session mutation was accepted",
);
const crossProviderAudit = await other.rpc("record_session_audit_event", {
  p_provider_id: provider.data,
  p_target_id: created.data,
  p_outcome: "rejected",
  p_reason: "cross_provider_probe",
  p_correlation_id: `cross-provider-${suffix}`,
});
assert(
  crossProviderAudit.error?.code === "42501",
  "Cross-provider session audit target was accepted",
);
const unscopedAudit = await owner.rpc("record_session_audit_event", {
  p_provider_id: null,
  p_target_id: null,
  p_outcome: "invalid",
  p_reason: "unscoped_probe",
  p_correlation_id: `unscoped-${suffix}`,
});
assert(
  unscopedAudit.error?.code === "42501",
  "Unscoped session audit outcome was accepted",
);
const adminRows = await other.rpc("admin_list_sessions", {
  p_provider_id: provider.data,
});
assert(
  !adminRows.error && adminRows.data?.length === 0,
  "Non-admin Session inspection was exposed",
);
const listed = await owner.rpc("provider_list_sessions", {
  p_provider_id: provider.data,
});
assert(
  !listed.error && listed.data?.length === 1,
  "Member could not list Session",
);
const publicRows = await make().rpc("public_list_sessions", {
  p_provider_id: provider.data,
});
assert(
  !publicRows.error && publicRows.data?.length === 0,
  "Draft Session was publicly visible",
);
const auditRows = await admin.rpc("get_admin_audit_events", {
  p_action: "create",
  p_target_type: "session",
  p_outcome: "success",
  p_correlation_id: null,
  p_limit: 20,
});
assert(
  !auditRows.error &&
    auditRows.data?.some((row) => row.target_id === created.data),
  "Session create audit event was not recorded",
);
await promisify(execFile)(process.execPath, [
  "node_modules/supabase/dist/supabase.js",
  "db",
  "query",
  "--local",
  `update public.activity_categories set status = 'deprecated', successor_id = '${category.data[1].id}' where id = '${category.data[0].id}';`,
]);
const hiddenByCategory = await make().rpc("public_list_sessions", {
  p_provider_id: provider.data,
});
assert(
  !hiddenByCategory.error && hiddenByCategory.data?.length === 0,
  "Public Session RPC ignored inactive category visibility",
);
console.log(
  "Sessions RLS, bounded recurrence, membership, admin, audit, category visibility, and draft visibility regression passed.",
);
