import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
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
async function signUp(target, label) {
  const result = await target.auth.signUp({
    email: `elumi-portal-${label}-${suffix}@example.com`,
    password: "LocalPortalPassphrase 123!",
  });
  assert(!result.error && result.data.session, `${label} sign-up failed.`);
}
await signUp(owner, "owner");
await signUp(other, "other");
const created = await owner.rpc("provider_create_for_owner", {
  p_payload: {
    name: "Portal Provider",
    description: "Private draft",
    public_address: "Legacy address",
  },
});
assert(
  !created.error && typeof created.data === "string",
  "Owner could not create a Provider.",
);
const id = created.data;
const ownerRows = await owner.rpc("provider_list_manageable");
const otherRows = await other.rpc("provider_list_manageable");
assert(
  !ownerRows.error && ownerRows.data?.some((row) => row.id === id),
  "Owner could not list own Provider.",
);
assert(
  !otherRows.error && !otherRows.data?.some((row) => row.id === id),
  "Other user could read another Provider.",
);
const denied = await other.rpc("provider_update_for_member", {
  p_provider_id: id,
  p_payload: { name: "Tampered" },
  p_expected_updated_at: ownerRows.data.find((row) => row.id === id).updated_at,
});
assert(denied.error, "Cross-Provider update was not denied.");
const missingVersion = await owner.rpc("provider_update_for_member", {
  p_provider_id: id,
  p_payload: { name: "Missing version" },
  p_expected_updated_at: null,
});
assert(missingVersion.error, "Missing optimistic version was accepted.");
const taxonomyDenied = await other.rpc("provider_assign_taxonomy", {
  p_provider_id: id,
  p_provider_type_ids: [],
  p_activity_category_ids: [],
});
assert(
  taxonomyDenied.error,
  "Cross-Provider taxonomy assignment was accepted.",
);
const updated = await owner.rpc("provider_update_for_member", {
  p_provider_id: id,
  p_payload: {
    name: "Updated Portal Provider",
    slug: `attacker-${suffix}`,
    public_address: "Attacker address",
  },
  p_expected_updated_at: ownerRows.data.find((row) => row.id === id).updated_at,
});
assert(!updated.error, "Owner could not update own Provider.");
const afterUpdate = await owner.rpc("provider_get_manageable", {
  p_provider_id: id,
});
assert(
  !afterUpdate.error &&
    typeof afterUpdate.data?.slug === "string" &&
    afterUpdate.data.slug !== `attacker-${suffix}`,
  "Provider member could change the system-managed slug.",
);
assert(
  !afterUpdate.error && afterUpdate.data?.public_address === "Legacy address",
  "Provider member could change the legacy address owned by Locations.",
);
const publicRead = await client().from("providers").select("id").eq("id", id);
assert(
  !publicRead.error && publicRead.data?.length === 0,
  "Inactive draft was publicly readable.",
);
const currentUser = await owner.auth.getUser();
const inactiveClaim = await owner.from("provider_claim_requests").insert({
  provider_id: id,
  claimant_profile_id: currentUser.data.user?.id,
  status: "pending",
});
assert(inactiveClaim.error, "Inactive Provider accepted a claim.");
console.log("Provider portal RLS integration passed.");
