import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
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
    .map((match) => [match[1], match[2]]),
);
const client = () =>
  createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
const suffix = Date.now();
const owner = client();
const other = client();
const admin = client();
async function signup(target, label) {
  const result = await target.auth.signUp({
    email: `elumi-location-${label}-${suffix}@example.com`,
    password: "LocalLocationPassphrase 123!",
  });
  assert(!result.error && result.data.session, `${label} sign-up failed.`);
}
await signup(owner, "owner");
await signup(other, "other");
const adminUser = await admin.auth.signUp({
  email: `elumi-location-admin-${suffix}@example.com`,
  password: "LocalLocationAdminPassphrase 123!",
});
assert(!adminUser.error && adminUser.data.user, "Admin sign-up failed.");
await promisify(execFile)(process.execPath, [
  "node_modules/supabase/dist/supabase.js",
  "db",
  "query",
  "--local",
  `insert into public.platform_role_assignments (profile_id, role) values ('${adminUser.data.user.id}', 'admin');`,
]);
const created = await owner.rpc("provider_create_for_owner", {
  p_payload: { slug: `location-${suffix}`, name: "Location Fixture" },
});
assert(
  !created.error && typeof created.data === "string",
  "Provider fixture creation failed.",
);
const providerId = created.data;
const location = await owner.rpc("provider_create_location", {
  p_provider_id: providerId,
  p_payload: {
    name: "Main studio",
    city: "Toronto",
    country: "Canada",
    is_default: true,
  },
});
assert(!location.error && location.data, "Owner could not create a Location.");
const rows = await owner.rpc("provider_list_locations", {
  p_provider_id: providerId,
});
assert(
  !rows.error && rows.data?.length === 1 && rows.data[0].is_default,
  "Owner could not read the default Location.",
);
const denied = await other.rpc("provider_create_location", {
  p_provider_id: providerId,
  p_payload: { name: "Unauthorized" },
});
assert(
  denied.error && denied.error.code === "42501",
  "Non-member Location mutation was accepted.",
);
const anonymousAdminCall = await client().rpc("admin_set_location_status", {
  p_location_id: location.data,
  p_status: "inactive",
  p_expected_updated_at: rows.data[0].updated_at,
});
assert(
  anonymousAdminCall.error,
  "Anonymous Admin Location RPC execution was exposed.",
);
const audit = await admin.rpc("get_admin_audit_events", {
  p_target_type: "location",
  p_limit: 20,
});
assert(
  !audit.error &&
    audit.data?.some((event) => event.target_id === location.data),
  "Location lifecycle audit event was not recorded.",
);
const rejectedAudit = await owner.rpc("record_location_audit_event", {
  p_target_id: location.data,
  p_outcome: "rejected",
  p_reason: "provider_membership_required",
});
assert(
  !rejectedAudit.error,
  "Rejected Location audit outcome could not be recorded.",
);
const auditedFailure = await admin.rpc("get_admin_audit_events", {
  p_target_type: "location",
  p_outcome: "rejected",
  p_limit: 20,
});
assert(
  !auditedFailure.error &&
    auditedFailure.data?.some((event) => event.target_id === location.data),
  "Rejected Location audit outcome was not queryable.",
);
const publicBefore = await client().rpc("public_list_locations", {
  p_provider_id: providerId,
});
assert(
  !publicBefore.error && publicBefore.data?.length === 0,
  "Inactive Provider Location was publicly visible.",
);
const activated = await owner.rpc("provider_set_location_status", {
  p_location_id: location.data,
  p_status: "active",
  p_expected_updated_at: rows.data[0].updated_at,
});
assert(!activated.error, "Owner could not activate the Location.");
const adminRows = await admin.rpc("admin_list_locations", {
  p_provider_id: providerId,
});
assert(
  !adminRows.error && adminRows.data?.[0]?.is_default,
  "Admin lifecycle did not preserve the active default Location invariant.",
);
const publicAfter = await client().rpc("public_list_locations", {
  p_provider_id: providerId,
});
assert(
  !publicAfter.error && publicAfter.data?.length === 0,
  "Inactive Provider remained publicly visible after Location activation.",
);
console.log("Locations RLS/public visibility regression passed.");
