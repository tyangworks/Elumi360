import { readFile } from "node:fs/promises";

import { createClient } from "@supabase/supabase-js";

function readPublicEnv(contents) {
  const values = {};
  for (const line of contents.split(/\r?\n/u)) {
    const match = line.match(
      /^\s*(NEXT_PUBLIC_SUPABASE_URL|NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)=(.*)\s*$/u,
    );
    if (match) values[match[1]] = match[2].replace(/^['"]|['"]$/gu, "");
  }
  return values;
}

async function getConfig() {
  const contents = await readFile(".env.local", "utf8");
  const values = readPublicEnv(contents);
  if (
    !values.NEXT_PUBLIC_SUPABASE_URL ||
    !values.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    throw new Error(
      "Local public Supabase configuration is missing from .env.local.",
    );
  }
  return values;
}

function client(url, key) {
  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function signUp(supabase, label) {
  const email = `elumi-profile-rls-${label}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
  const { data, error } = await supabase.auth.signUp({
    email,
    password: "LocalProfilePassphrase 123!",
  });
  assert(
    !error && data.user && data.session,
    "Local sign-up did not return a session.",
  );
  return { client: supabase, userId: data.user.id };
}

async function main() {
  const config = await getConfig();
  const anonymous = client(
    config.NEXT_PUBLIC_SUPABASE_URL,
    config.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  const userA = await signUp(
    client(
      config.NEXT_PUBLIC_SUPABASE_URL,
      config.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    ),
    "a",
  );
  const userB = await signUp(
    client(
      config.NEXT_PUBLIC_SUPABASE_URL,
      config.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    ),
    "b",
  );

  const ownA = await userA.client
    .from("profiles")
    .select("id,display_name")
    .eq("id", userA.userId);
  const ownB = await userB.client
    .from("profiles")
    .select("id,display_name")
    .eq("id", userB.userId);
  assert(
    !ownA.error && ownA.data?.length === 1,
    "User A profile trigger/read failed.",
  );
  assert(
    !ownB.error && ownB.data?.length === 1,
    "User B profile trigger/read failed.",
  );

  const crossReadA = await userA.client
    .from("profiles")
    .select("id")
    .eq("id", userB.userId);
  const crossReadB = await userB.client
    .from("profiles")
    .select("id")
    .eq("id", userA.userId);
  assert(
    !crossReadA.error && crossReadA.data?.length === 0,
    "User A could read User B profile.",
  );
  assert(
    !crossReadB.error && crossReadB.data?.length === 0,
    "User B could read User A profile.",
  );

  const updateA = await userA.client
    .from("profiles")
    .update({ display_name: "Profile User A" })
    .eq("id", userA.userId)
    .select("id,display_name");
  const updateB = await userB.client
    .from("profiles")
    .update({ display_name: "Profile User B" })
    .eq("id", userB.userId)
    .select("id,display_name");
  assert(
    !updateA.error && updateA.data?.length === 1,
    "User A own update failed.",
  );
  assert(
    !updateB.error && updateB.data?.length === 1,
    "User B own update failed.",
  );

  const crossUpdateA = await userA.client
    .from("profiles")
    .update({ display_name: "unauthorized" })
    .eq("id", userB.userId)
    .select("id");
  const crossUpdateB = await userB.client
    .from("profiles")
    .update({ display_name: "unauthorized" })
    .eq("id", userA.userId)
    .select("id");
  assert(
    !crossUpdateA.error && crossUpdateA.data?.length === 0,
    "User A cross-user update was not blocked.",
  );
  assert(
    !crossUpdateB.error && crossUpdateB.data?.length === 0,
    "User B cross-user update was not blocked.",
  );

  const anonymousRead = await anonymous
    .from("profiles")
    .select("id")
    .eq("id", userA.userId);
  assert(
    Boolean(anonymousRead.error) || anonymousRead.data?.length === 0,
    "Anonymous profile access was not blocked.",
  );

  const insert = await userA.client
    .from("profiles")
    .insert({ id: userA.userId, display_name: "not allowed" });
  const remove = await userA.client
    .from("profiles")
    .delete()
    .eq("id", userA.userId);
  const immutable = await userA.client
    .from("profiles")
    .update({ created_at: new Date().toISOString() })
    .eq("id", userA.userId);
  assert(
    Boolean(insert.error),
    "Authenticated profile insert was not blocked.",
  );
  assert(
    Boolean(remove.error),
    "Authenticated profile delete was not blocked.",
  );
  assert(
    Boolean(immutable.error),
    "Immutable profile-column update was not blocked.",
  );

  console.log("Profiles RLS integration passed.");
}

main().catch((error) => {
  console.error(
    error instanceof Error ? error.message : "Profiles RLS integration failed.",
  );
  process.exitCode = 1;
});
