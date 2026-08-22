import { readFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { createClient } from "@supabase/supabase-js";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function envValues(contents) {
  return Object.fromEntries(
    contents
      .split(/\r?\n/u)
      .filter(Boolean)
      .map((line) => {
        const index = line.indexOf("=");
        return [
          line.slice(0, index),
          line.slice(index + 1).replace(/^['"]|['"]$/gu, ""),
        ];
      }),
  );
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

async function main() {
  const env = envValues(await readFile(".env.local", "utf8"));
  const suffix = Date.now();
  const first = client(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  const second = client(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  const password = "LocalTaxonomyPassphrase 123!";
  const signUp = async (target, label) => {
    const result = await target.auth.signUp({
      email: "elumi-taxonomy-" + label + "-" + suffix + "@example.com",
      password,
    });
    assert(
      !result.error && result.data.user && result.data.session,
      label + " sign-up failed.",
    );
    return result.data.user.id;
  };
  const firstId = await signUp(first, "first");
  const secondId = await signUp(second, "second");
  const query = promisify(execFile);
  await query(process.execPath, [
    "node_modules/supabase/dist/supabase.js",
    "db",
    "query",
    "--local",
    "insert into public.platform_role_assignments (profile_id, role) values ('" +
      firstId +
      "', 'admin'), ('" +
      secondId +
      "', 'admin');",
  ]);

  const insert = async (target, label) => {
    const result = await target
      .from("activity_categories")
      .insert({
        code: "concurrency_" + suffix + "_" + label.replaceAll("-", "_"),
        slug: "concurrency-" + suffix + "-" + label,
        name_en: "Concurrency " + label,
        name_zh: "并发" + label,
      })
      .select("id,updated_at")
      .single();
    assert(
      !result.error && result.data,
      "Could not create concurrency fixture: " +
        (result.error?.message ?? "missing row"),
    );
    return result.data;
  };
  const source = await insert(first, "source");
  const targetA = await insert(first, "target-a");
  const targetB = await insert(first, "target-b");
  const [left, right] = await Promise.all([
    first.rpc("admin_merge_activity_category", {
      p_source_id: source.id,
      p_successor_id: targetA.id,
      p_expected_updated_at: source.updated_at,
    }),
    second.rpc("admin_merge_activity_category", {
      p_source_id: source.id,
      p_successor_id: targetB.id,
      p_expected_updated_at: source.updated_at,
    }),
  ]);
  const successes = [left, right].filter((result) => !result.error);
  const failures = [left, right].filter((result) => result.error);
  assert(
    successes.length === 1 && failures.length === 1,
    "Competing merges did not serialize to one success and one conflict: " +
      JSON.stringify([left.error?.message, right.error?.message]),
  );
  assert(
    failures[0].error.code === "40001" ||
      failures[0].error.message.includes("conflict"),
    "The losing merge did not return a truthful concurrency conflict.",
  );
  const sourceRead = await first
    .from("activity_categories")
    .select("status,successor_id")
    .eq("id", source.id)
    .single();
  assert(
    !sourceRead.error &&
      sourceRead.data.status === "deprecated" &&
      [targetA.id, targetB.id].includes(sourceRead.data.successor_id),
    "The serialized merge did not leave one coherent successor state.",
  );
  console.log("Taxonomy concurrent merge regression passed.");
}

main().catch((error) => {
  console.error(
    error instanceof Error
      ? error.message
      : "Taxonomy concurrency regression failed.",
  );
  process.exitCode = 1;
});
