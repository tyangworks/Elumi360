import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";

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
const make = () =>
  createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
const owner = make();
const other = make();
const suffix = Date.now();
const password = "LocalTask051RuntimePassphrase 123!";

async function signUp(client, label) {
  const result = await client.auth.signUp({
    email: `task051-runtime-${label}-${suffix}@example.com`,
    password,
  });
  assert(!result.error && result.data.session, `${label} sign-up failed`);
}

async function createFixture(client, providerName, slug) {
  const provider = await client.rpc("provider_create_for_owner", {
    p_payload: { name: providerName, slug },
  });
  assert(!provider.error && provider.data, `${providerName} creation failed`);
  return provider.data;
}

async function createSession(client, providerId, categoryId, index) {
  const program = await client.rpc("provider_create_program", {
    p_provider_id: providerId,
    p_payload: {
      activity_category_id: categoryId,
      slug: `runtime-program-${index}`,
      title_en: `Runtime Program ${index}`,
      title_zh: `运行项目 ${index}`,
      location_ids: [],
    },
  });
  assert(!program.error && program.data, `Program ${index} creation failed`);
  const session = await client.rpc("provider_create_session", {
    p_program_id: program.data,
    p_payload: {
      slug: `runtime-session-${index}`,
      title_en: `Runtime Session ${index}`,
      title_zh: `运行场次 ${index}`,
      recurrence: { frequency: "weekly", interval: 1, max_occurrences: 2 },
      location_ids: [],
    },
  });
  assert(!session.error && session.data, `Session ${index} creation failed`);
  return session.data;
}

await signUp(owner, "owner");
await signUp(other, "other");
const category = await make()
  .from("activity_categories")
  .select("id")
  .eq("status", "active")
  .limit(1);
assert(category.data?.[0], "No active category fixture");

const providerA = await createFixture(
  owner,
  "TASK-051 Aggregate Provider A",
  `task051-aggregate-a-${suffix}`,
);
const emptyProvider = await createFixture(
  owner,
  "TASK-051 Empty Provider",
  `task051-empty-${suffix}`,
);
const providerB = await createFixture(
  other,
  "TASK-051 Aggregate Provider B",
  `task051-aggregate-b-${suffix}`,
);
const sessionA1 = await createSession(owner, providerA, category.data[0].id, 1);
const sessionA2 = await createSession(owner, providerA, category.data[0].id, 2);
const sessionB = await createSession(other, providerB, category.data[0].id, 3);

const occurrenceA1 = await owner.rpc("provider_create_occurrence", {
  p_session_id: sessionA1,
  p_payload: {
    starts_at: "2026-01-10T09:00",
    ends_at: "2026-01-10T10:00",
    timezone: "America/Toronto",
  },
});
const occurrenceA2 = await owner.rpc("provider_create_occurrence", {
  p_session_id: sessionA2,
  p_payload: {
    starts_at: "2026-03-08T09:00",
    ends_at: "2026-03-08T10:00",
    timezone: "America/Toronto",
  },
});
const occurrenceB = await other.rpc("provider_create_occurrence", {
  p_session_id: sessionB,
  p_payload: {
    starts_at: "2026-01-11T09:00",
    ends_at: "2026-01-11T10:00",
    timezone: "America/Toronto",
  },
});
for (const [label, result] of [
  ["A1", occurrenceA1],
  ["A2", occurrenceA2],
  ["B", occurrenceB],
])
  assert(!result.error && result.data, `Occurrence ${label} creation failed`);

const inventoryA1 = await owner.rpc("provider_create_inventory", {
  p_occurrence_id: occurrenceA1.data,
  p_payload: { capacity: 10 },
});
const inventoryA2 = await owner.rpc("provider_create_inventory", {
  p_occurrence_id: occurrenceA2.data,
  p_payload: { capacity: 20 },
});
const inventoryB = await other.rpc("provider_create_inventory", {
  p_occurrence_id: occurrenceB.data,
  p_payload: { capacity: 30 },
});
assert(!inventoryA1.error && inventoryA1.data, "Inventory A1 creation failed");
assert(!inventoryA2.error && inventoryA2.data, "Inventory A2 creation failed");
assert(!inventoryB.error && inventoryB.data, "Inventory B creation failed");

const from = "2026-01-01T00:00:00Z";
const to = "2026-12-31T00:00:00Z";
const aggregateOccurrences = await owner.rpc(
  "provider_list_occurrences_for_provider",
  { p_provider_id: providerA, p_from: from, p_to: to },
);
assert(
  !aggregateOccurrences.error && aggregateOccurrences.data?.length === 2,
  "Provider A occurrence aggregate did not return its populated rows",
);
assert(
  aggregateOccurrences.data.every((row) =>
    [
      "id",
      "session_id",
      "location_id",
      "starts_at",
      "ends_at",
      "timezone",
      "status",
      "provenance",
      "generation_key",
      "cancellation_reason",
      "created_at",
      "updated_at",
    ].every((key) => Object.hasOwn(row, key)),
  ),
  "Occurrence aggregate projection is missing a declared column",
);
assert(
  aggregateOccurrences.data.some((row) =>
    row.starts_at.startsWith("2026-03-08T13:00:00"),
  ),
  "Provider aggregate did not preserve the DST-aware UTC occurrence instant",
);
assert(
  aggregateOccurrences.data.every(
    (row) => row.id !== occurrenceB.data && row.id !== providerB,
  ),
  "Provider A occurrence aggregate leaked Provider B data",
);

const aggregateInventory = await owner.rpc(
  "provider_list_inventory_for_provider",
  { p_provider_id: providerA, p_from: from, p_to: to },
);
assert(
  !aggregateInventory.error && aggregateInventory.data?.length === 2,
  "Provider A inventory aggregate did not return its populated rows",
);
assert(
  aggregateInventory.data.every((row) =>
    [
      "id",
      "occurrence_id",
      "capacity",
      "held_count",
      "reserved_count",
      "confirmed_count",
      "created_at",
      "updated_at",
    ].every((key) => Object.hasOwn(row, key)),
  ),
  "Inventory aggregate projection is missing a declared column",
);
assert(
  aggregateInventory.data.every((row) => row.held_count === 0),
  "Aggregate inventory read fabricated or mutated held counts",
);

const emptyOccurrences = await owner.rpc(
  "provider_list_occurrences_for_provider",
  { p_provider_id: emptyProvider, p_from: from, p_to: to },
);
const emptyInventory = await owner.rpc("provider_list_inventory_for_provider", {
  p_provider_id: emptyProvider,
  p_from: from,
  p_to: to,
});
assert(
  !emptyOccurrences.error && emptyOccurrences.data?.length === 0,
  "Empty Provider occurrence aggregate was not a valid empty result",
);
assert(
  !emptyInventory.error && emptyInventory.data?.length === 0,
  "Empty Provider inventory aggregate was not a valid empty result",
);

for (const [name, args] of [
  [
    "occurrence",
    {
      p_provider_id: providerA,
      p_from: "2024-01-01T00:00:00Z",
      p_to: "2027-01-02T00:00:00Z",
    },
  ],
  [
    "inventory",
    {
      p_provider_id: providerA,
      p_from: "2026-02-01T00:00:00Z",
      p_to: "2026-01-01T00:00:00Z",
    },
  ],
]) {
  const result = await owner.rpc(
    name === "occurrence"
      ? "provider_list_occurrences_for_provider"
      : "provider_list_inventory_for_provider",
    args,
  );
  assert(result.error?.code === "22023", `${name} invalid bound was accepted`);
}

const deniedOccurrence = await other.rpc(
  "provider_list_occurrences_for_provider",
  { p_provider_id: providerA, p_from: from, p_to: to },
);
const deniedInventory = await other.rpc(
  "provider_list_inventory_for_provider",
  {
    p_provider_id: providerA,
    p_from: from,
    p_to: to,
  },
);
assert(
  !deniedOccurrence.error && deniedOccurrence.data?.length === 0,
  "Unauthorized occurrence aggregate leaked Provider A data",
);
assert(
  !deniedInventory.error && deniedInventory.data?.length === 0,
  "Unauthorized inventory aggregate leaked Provider A data",
);

console.log(
  "TASK-051 bounded aggregate, Provider isolation, empty/populated, projection, DST, inventory semantics, and authorization regression passed.",
);
