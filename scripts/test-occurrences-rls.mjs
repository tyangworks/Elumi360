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
  password = "LocalOccurrencePassphrase 123!",
) {
  const result = await client.auth.signUp({
    email: `occurrence-${name}-${suffix}@example.com`,
    password,
  });
  assert(!result.error && result.data.session, `${name} sign-up failed`);
  return result.data.user.id;
}
const adminId = await signup(
  admin,
  "admin",
  "LocalOccurrenceAdminPassphrase 123!",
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
const categories = await make()
  .from("activity_categories")
  .select("id")
  .eq("status", "active")
  .limit(1);
assert(categories.data?.[0], "No active category fixture");
const provider = await owner.rpc("provider_create_for_owner", {
  p_payload: { slug: `occurrence-${suffix}`, name: "Occurrence Fixture" },
});
assert(provider.data, "Provider fixture failed");
const program = await owner.rpc("provider_create_program", {
  p_provider_id: provider.data,
  p_payload: {
    activity_category_id: categories.data[0].id,
    slug: "occurrence-program",
    title_en: "Occurrence Program",
    title_zh: "活动项目",
    location_ids: [],
  },
});
assert(program.data, "Program fixture failed");
const session = await owner.rpc("provider_create_session", {
  p_program_id: program.data,
  p_payload: {
    slug: "occurrence-session",
    title_en: "Occurrence Session",
    title_zh: "活动场次",
    recurrence: { frequency: "weekly", interval: 1, max_occurrences: 4 },
    location_ids: [],
  },
});
assert(session.data, "Session fixture failed");
const created = await owner.rpc("provider_create_occurrence", {
  p_session_id: session.data,
  p_payload: {
    starts_at: "2026-01-10T09:00",
    ends_at: "2026-01-10T10:00",
    timezone: "America/Toronto",
    provenance: "manual",
  },
});
assert(created.data, "Member could not create occurrence");
const listed = await owner.rpc("provider_list_occurrences", {
  p_session_id: session.data,
});
assert(
  !listed.error && listed.data?.length === 1,
  "Member could not list occurrence",
);
assert(
  listed.data[0].starts_at.startsWith("2026-01-10T14:00:00"),
  "Wall-clock occurrence was not converted using its IANA timezone",
);
const dstUpdate = await owner.rpc("provider_update_occurrence", {
  p_occurrence_id: created.data,
  p_payload: {
    starts_at: "2026-03-08T09:00",
    ends_at: "2026-03-08T10:00",
    timezone: "America/New_York",
    provenance: "manual",
  },
  p_expected_updated_at: listed.data[0].updated_at,
});
assert(!dstUpdate.error, "Non-host/DST timezone update failed");
const dstListed = await owner.rpc("provider_list_occurrences", {
  p_session_id: session.data,
});
assert(
  dstListed.data?.[0]?.starts_at.startsWith("2026-03-08T13:00:00"),
  "DST/non-host timezone conversion was not persisted in UTC",
);
const denied = await other.rpc("provider_create_occurrence", {
  p_session_id: session.data,
  p_payload: {
    starts_at: "2026-01-11T14:00",
    ends_at: "2026-01-11T15:00",
    timezone: "America/Toronto",
  },
});
assert(
  denied.error?.code === "42501",
  "Non-member occurrence mutation was accepted",
);
const invalid = await owner.rpc("provider_create_occurrence", {
  p_session_id: session.data,
  p_payload: {
    starts_at: "2026-01-11T14:00",
    ends_at: "2026-01-11T15:00",
    timezone: "Not/A_Timezone",
  },
});
assert(invalid.error?.code === "22023", "Invalid timezone was accepted");
const offsetInvalid = await owner.rpc("provider_create_occurrence", {
  p_session_id: session.data,
  p_payload: {
    starts_at: "2026-01-11T09:00:00Z",
    ends_at: "2026-01-11T10:00:00Z",
    timezone: "America/Toronto",
  },
});
assert(
  offsetInvalid.error?.code === "22023",
  "Offset-bearing create timestamp was silently reinterpreted",
);
const updateOffsetInvalid = await owner.rpc("provider_update_occurrence", {
  p_occurrence_id: created.data,
  p_payload: {
    starts_at: "2026-03-08T09:00:00+05:00",
    ends_at: "2026-03-08T10:00:00+05:00",
    timezone: "America/New_York",
  },
  p_expected_updated_at: dstListed.data[0].updated_at,
});
assert(
  updateOffsetInvalid.error?.code === "22023",
  "Offset-bearing update timestamp was silently reinterpreted",
);
for (const [label, starts_at] of [
  ["spring-forward gap", "2026-03-08T02:30"],
  ["fall-back overlap", "2026-11-01T01:30"],
]) {
  const dstTransition = await owner.rpc("provider_create_occurrence", {
    p_session_id: session.data,
    p_payload: {
      starts_at,
      ends_at: starts_at.replace(/T[0-9]{2}:[0-9]{2}$/u, "T03:30"),
      timezone: "America/New_York",
    },
  });
  assert(
    dstTransition.error?.code === "22023",
    `${label} local time was accepted`,
  );
}
for (const [label, p_from, p_start_time] of [
  ["generated spring-forward gap", "2026-03-08", "02:30"],
  ["generated fall-back overlap", "2026-11-01", "01:30"],
]) {
  const generatedDstTransition = await owner.rpc(
    "provider_expand_session_occurrences",
    {
      p_session_id: session.data,
      p_from,
      p_to: p_from,
      p_timezone: "America/New_York",
      p_start_time,
      p_end_time: "03:30",
      p_limit: 1,
    },
  );
  assert(
    generatedDstTransition.error?.code === "22023",
    `${label} was accepted`,
  );
}
const invalidAudit = await owner.rpc("record_occurrence_audit_event", {
  p_provider_id: provider.data,
  p_target_id: created.data,
  p_outcome: "invalid",
  p_reason: "invalid_occurrence_payload",
  p_correlation_id: `invalid-${suffix}`,
});
assert(!invalidAudit.error, "Invalid occurrence audit could not be recorded");
const expanded = await owner.rpc("provider_expand_session_occurrences", {
  p_session_id: session.data,
  p_from: "2026-01-01",
  p_to: "2026-02-28",
  p_timezone: "America/Toronto",
  p_start_time: "09:00",
  p_end_time: "10:00",
  p_limit: 4,
});
assert(
  !expanded.error && expanded.data === 4,
  "Bounded expansion did not create four occurrences",
);
const repeated = await owner.rpc("provider_expand_session_occurrences", {
  p_session_id: session.data,
  p_from: "2026-01-01",
  p_to: "2026-02-28",
  p_timezone: "America/Toronto",
  p_start_time: "09:00",
  p_end_time: "10:00",
  p_limit: 4,
});
assert(
  !repeated.error && repeated.data === 0,
  `Occurrence expansion was not idempotent: ${JSON.stringify(repeated.data)}`,
);
const audit = await admin.rpc("get_admin_audit_events", {
  p_action: "create",
  p_target_type: "occurrence",
  p_outcome: "success",
  p_correlation_id: null,
  p_limit: 20,
});
assert(
  !audit.error && audit.data?.some((row) => row.target_id === created.data),
  "Occurrence audit event was not recorded",
);
const invalidAuditRows = await admin.rpc("get_admin_audit_events", {
  p_action: "status_change",
  p_target_type: "occurrence",
  p_outcome: "invalid",
  p_correlation_id: `invalid-${suffix}`,
  p_limit: 20,
});
assert(
  !invalidAuditRows.error &&
    invalidAuditRows.data?.some((row) => row.target_id === created.data),
  "Invalid occurrence audit outcome was not queryable",
);
const publicRows = await make().rpc("public_list_occurrences", {
  p_provider_id: provider.data,
});
assert(!publicRows.error, "Public occurrence projection failed");
assert(
  publicRows.data?.every(
    (row) =>
      !Object.hasOwn(row, "provenance") &&
      !Object.hasOwn(row, "generation_key") &&
      !Object.hasOwn(row, "cancellation_reason"),
  ),
  "Public occurrence projection exposed internal metadata",
);
console.log(
  "Occurrence RLS, timezone validation, bounded idempotent expansion, audit, and failure-path regression passed.",
);
