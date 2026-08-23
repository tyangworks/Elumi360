import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve as resolvePath } from "node:path";

import { createClient } from "@supabase/supabase-js";

function assert(condition, message) {
  if (!condition) throw new Error(message);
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

async function localSql(sql) {
  const directory = await mkdtemp(join(tmpdir(), "elumi-claims-"));
  const file = join(directory, "query.sql");
  await writeFile(file, sql, "utf8");
  return new Promise((resolve, reject) => {
    const command = process.env.PSQL ?? process.execPath;
    const args = process.env.PSQL
      ? [
          process.env.SUPABASE_DB_URL ??
            "postgresql://postgres:postgres@127.0.0.1:54322/postgres",
          "-v",
          "ON_ERROR_STOP=1",
          "-c",
          sql,
        ]
      : [
          resolvePath("node_modules/supabase/dist/supabase.js"),
          "db",
          "query",
          "--local",
          "--file",
          file,
        ];
    const child = spawn(command, args, {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
      shell: false,
    });
    const stderr = [];
    child.stderr.on("data", (chunk) => stderr.push(chunk));
    child.once("error", (error) => {
      void rm(directory, { recursive: true, force: true });
      reject(error);
    });
    child.once("exit", (code) => {
      void rm(directory, { recursive: true, force: true });
      if (code === 0) resolve();
      else
        reject(
          new Error(
            Buffer.concat(stderr).toString("utf8").trim() ||
              `Local SQL query failed (exit ${code}).`,
          ),
        );
    });
  });
}

async function main() {
  const env = await readFile(".env.local", "utf8");
  const url = env.match(/^NEXT_PUBLIC_SUPABASE_URL=(.*)$/mu)?.[1]?.trim();
  const key = env
    .match(/^NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=(.*)$/mu)?.[1]
    ?.trim();
  assert(url && key, "Local public Supabase configuration is missing.");
  const owner = client(url, key);
  const other = client(url, key);
  const anonymous = client(url, key);
  const suffix = Date.now();
  const signUp = async (target, label) => {
    const result = await target.auth.signUp({
      email: `elumi-claims-${label}-${suffix}@example.com`,
      password: "LocalClaimsPassphrase 123!",
    });
    assert(
      !result.error && result.data.user && result.data.session,
      `${label} sign-up failed.`,
    );
    return result.data.user.id;
  };
  const ownerId = await signUp(owner, "owner");
  await signUp(other, "other");
  const providerId = "123e4567-e89b-12d3-a456-426614174000";
  const inactiveProviderId = "223e4567-e89b-12d3-a456-426614174000";
  await localSql(
    `insert into public.providers (id, slug, name, status) values ('${providerId}', 'claims-provider-${suffix}', 'Claims Provider', 'active'), ('${inactiveProviderId}', 'inactive-claims-provider-${suffix}', 'Inactive Claims Provider', 'inactive');`,
  );

  const ownerInsert = await owner
    .from("provider_claim_requests")
    .insert({
      provider_id: providerId,
      claimant_profile_id: ownerId,
      status: "pending",
    })
    .select()
    .single();
  assert(!ownerInsert.error, "Claim owner could not submit a pending claim.");
  const duplicate = await owner.from("provider_claim_requests").insert({
    provider_id: providerId,
    claimant_profile_id: ownerId,
    status: "pending",
  });
  assert(duplicate.error, "Duplicate pending claim was accepted.");
  const ownRows = await owner
    .from("provider_claim_requests")
    .select("claimant_profile_id");
  const otherRows = await other
    .from("provider_claim_requests")
    .select("claimant_profile_id");
  const anonymousRows = await anonymous
    .from("provider_claim_requests")
    .select("id");
  assert(
    !ownRows.error &&
      ownRows.data?.length === 1 &&
      ownRows.data[0].claimant_profile_id === ownerId,
    "Claimant cannot read own claim.",
  );
  assert(
    !otherRows.error && otherRows.data?.length === 0,
    "Cross-user claim read was exposed.",
  );
  assert(anonymousRows.error, "Anonymous claim read was not blocked.");
  const inactiveInsert = await owner.from("provider_claim_requests").insert({
    provider_id: inactiveProviderId,
    claimant_profile_id: ownerId,
    status: "pending",
  });
  assert(inactiveInsert.error, "Inactive Provider claim was accepted.");
  const crossInsert = await other.from("provider_claim_requests").insert({
    provider_id: providerId,
    claimant_profile_id: ownerId,
    status: "pending",
  });
  assert(crossInsert.error, "Cross-user claim insert was accepted.");
  await localSql(
    `delete from public.providers where id in ('${providerId}', '${inactiveProviderId}');`,
  );
  console.log("Provider claims RLS integration passed.");
}

main().catch((error) => {
  console.error(
    error instanceof Error
      ? error.message
      : "Provider claims RLS integration failed.",
  );
  process.exitCode = 1;
});
