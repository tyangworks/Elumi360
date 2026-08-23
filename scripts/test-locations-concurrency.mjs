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
const client = () =>
  createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
const suffix = Date.now();
const first = client();
const second = client();
async function signup(target, label) {
  const result = await target.auth.signUp({
    email: `elumi-location-concurrency-${label}-${suffix}@example.com`,
    password: "LocalLocationConcurrencyPassphrase 123!",
  });
  assert(!result.error && result.data.session, `${label} sign-up failed.`);
}
await signup(first, "first");
await signup(second, "second");
const provider = await first.rpc("provider_create_for_owner", {
  p_payload: {
    slug: `location-concurrency-${suffix}`,
    name: "Concurrency Fixture",
  },
});
assert(!provider.error, "Provider fixture creation failed.");
const created = await first.rpc("provider_create_location", {
  p_provider_id: provider.data,
  p_payload: { name: "Concurrent location" },
});
assert(!created.error, "Location fixture creation failed.");
const read = await first.rpc("provider_list_locations", {
  p_provider_id: provider.data,
});
const expected = read.data[0].updated_at;
const [left, right] = await Promise.all([
  first.rpc("provider_update_location", {
    p_location_id: created.data,
    p_payload: { name: "Left" },
    p_expected_updated_at: expected,
  }),
  first.rpc("provider_update_location", {
    p_location_id: created.data,
    p_payload: { name: "Right" },
    p_expected_updated_at: expected,
  }),
]);
const successes = [left, right].filter((result) => !result.error);
const conflicts = [left, right].filter(
  (result) => result.error && result.error.code === "40001",
);
assert(
  successes.length === 1 && conflicts.length === 1,
  "Concurrent updates did not serialize to one success and one conflict.",
);
console.log("Locations concurrency regression passed.");
