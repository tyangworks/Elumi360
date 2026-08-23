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
async function signup(
  client,
  name,
  password = "LocalInventoryPassphrase 123!",
) {
  const result = await client.auth.signUp({
    email: `inventory-${name}-${suffix}@example.com`,
    password,
  });
  assert(!result.error && result.data.session, `${name} sign-up failed`);
  return result.data.user.id;
}
const adminId = await signup(
  admin,
  "admin",
  "LocalInventoryAdminPassphrase 123!",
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
  .limit(1);
assert(category.data?.[0], "No active category fixture");
const provider = await owner.rpc("provider_create_for_owner", {
  p_payload: { slug: `inventory-${suffix}`, name: "Inventory Fixture" },
});
assert(provider.data, "Provider fixture failed");
const program = await owner.rpc("provider_create_program", {
  p_provider_id: provider.data,
  p_payload: {
    activity_category_id: category.data[0].id,
    slug: "inventory-program",
    title_en: "Inventory Program",
    title_zh: "名额项目",
    location_ids: [],
  },
});
assert(program.data, "Program fixture failed");
const session = await owner.rpc("provider_create_session", {
  p_program_id: program.data,
  p_payload: {
    slug: "inventory-session",
    title_en: "Inventory Session",
    title_zh: "名额场次",
    recurrence: { frequency: "weekly", interval: 1, max_occurrences: 2 },
    location_ids: [],
  },
});
assert(session.data, "Session fixture failed");
const occurrence = await owner.rpc("provider_create_occurrence", {
  p_session_id: session.data,
  p_payload: {
    starts_at: "2026-01-10T09:00",
    ends_at: "2026-01-10T10:00",
    timezone: "America/Toronto",
  },
});
assert(occurrence.data, "Occurrence fixture failed");
const created = await owner.rpc("provider_create_inventory", {
  p_occurrence_id: occurrence.data,
  p_payload: { capacity: 10 },
});
assert(created.data, "Member could not create inventory");
const listed = await owner.rpc("provider_list_inventory", {
  p_occurrence_id: occurrence.data,
});
assert(
  !listed.error && listed.data?.length === 1 && listed.data[0].capacity === 10,
  "Member could not list persisted inventory",
);
const denied = await other.rpc("provider_create_inventory", {
  p_occurrence_id: occurrence.data,
  p_payload: { capacity: 5 },
});
assert(
  denied.error?.code === "42501",
  "Non-member inventory mutation accepted",
);
const invalid = await owner.rpc("provider_update_inventory", {
  p_inventory_id: created.data,
  p_payload: { capacity: 2, held_count: 2, reserved_count: 1 },
  p_expected_updated_at: listed.data[0].updated_at,
});
assert(
  invalid.error?.code === "22023",
  "Inconsistent inventory counts accepted",
);
const invalidAudit = await owner.rpc("record_inventory_audit_event", {
  p_provider_id: provider.data,
  p_target_id: created.data,
  p_outcome: "invalid",
  p_reason: "invalid_inventory_payload",
  p_correlation_id: `invalid-${suffix}`,
});
assert(!invalidAudit.error, "Invalid inventory audit could not be recorded");
const failedAudit = await owner.rpc("record_inventory_audit_event", {
  p_provider_id: provider.data,
  p_target_id: created.data,
  p_outcome: "failed",
  p_reason: "inventory_update_exception",
  p_correlation_id: `failed-${suffix}`,
});
assert(!failedAudit.error, "Failed inventory audit could not be recorded");
const deniedAudit = await other.rpc("record_inventory_audit_event", {
  p_provider_id: provider.data,
  p_target_id: created.data,
  p_outcome: "rejected",
  p_reason: "unauthorized_inventory_mutation",
  p_correlation_id: `denied-${suffix}`,
});
assert(
  deniedAudit.error?.code === "42501",
  "Non-member inventory audit accepted",
);
const expected = listed.data[0].updated_at;
const [first, second] = await Promise.all([
  owner.rpc("provider_update_inventory", {
    p_inventory_id: created.data,
    p_payload: {
      capacity: 10,
      held_count: 2,
      reserved_count: 2,
      confirmed_count: 1,
    },
    p_expected_updated_at: expected,
  }),
  owner.rpc("provider_update_inventory", {
    p_inventory_id: created.data,
    p_payload: {
      capacity: 10,
      held_count: 3,
      reserved_count: 2,
      confirmed_count: 1,
    },
    p_expected_updated_at: expected,
  }),
]);
const outcomes = [first, second];
assert(
  outcomes.filter((result) => !result.error).length === 1 &&
    outcomes.filter((result) => result.error?.code === "40001").length === 1,
  "Concurrent inventory updates did not produce one success and one conflict",
);
const current = await owner.rpc("provider_list_inventory", {
  p_occurrence_id: occurrence.data,
});
assert(
  !current.error &&
    current.data?.[0].capacity === 10 &&
    current.data[0].held_count +
      current.data[0].reserved_count +
      current.data[0].confirmed_count <
      10,
  "Concurrent inventory update left invalid persisted counts",
);
const programRows = await owner.rpc("provider_list_programs", {
  p_provider_id: provider.data,
});
await promisify(execFile)(process.execPath, [
  "node_modules/supabase/dist/supabase.js",
  "db",
  "query",
  "--local",
  `update public.providers set status = 'active' where id = '${provider.data}';`,
]);
const publishedProgram = await owner.rpc("provider_set_program_status", {
  p_program_id: program.data,
  p_status: "published",
  p_expected_updated_at: programRows.data[0].updated_at,
});
assert(
  !publishedProgram.error,
  `Program could not be published for public projection: ${JSON.stringify(publishedProgram.error)}`,
);
const sessionRows = await owner.rpc("provider_list_sessions", {
  p_provider_id: provider.data,
});
const publishedSession = await owner.rpc("provider_set_session_status", {
  p_session_id: session.data,
  p_status: "published",
  p_expected_updated_at: sessionRows.data[0].updated_at,
});
assert(
  !publishedSession.error,
  "Session could not be published for public projection",
);
const publicRows = await make().rpc("public_list_occurrence_inventory", {
  p_provider_id: provider.data,
});
assert(
  !publicRows.error &&
    publicRows.data?.length === 1 &&
    publicRows.data[0].capacity === 10 &&
    publicRows.data[0].remaining_capacity ===
      10 -
        current.data[0].held_count -
        current.data[0].reserved_count -
        current.data[0].confirmed_count,
  "Public availability was not derived from persisted inventory",
);
const adminRows = await admin.rpc("admin_list_inventory", {
  p_provider_id: provider.data,
});
assert(
  !adminRows.error && adminRows.data?.length === 1,
  "Admin inventory inspection failed",
);
const auditRows = await admin.rpc("get_admin_audit_events", {
  p_action: "create",
  p_target_type: "inventory",
  p_outcome: "success",
  p_correlation_id: null,
  p_limit: 20,
});
assert(
  !auditRows.error &&
    auditRows.data?.some((row) => row.target_id === created.data),
  "Inventory create audit event was not recorded",
);
console.log(
  "Inventory bounds, RLS, audit, transactional concurrency, and truthful public availability regression passed.",
);
