import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve as resolvePath } from "node:path";

import { createClient } from "@supabase/supabase-js";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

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

function client(url, key) {
  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
}

async function runLocalSql(sql) {
  const directory = await mkdtemp(join(tmpdir(), "elumi-membership-"));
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
    const stdout = [];
    const stderr = [];
    child.stdout.on("data", (chunk) => stdout.push(chunk));
    child.stderr.on("data", (chunk) => stderr.push(chunk));
    child.once("error", (error) => {
      void rm(directory, { recursive: true, force: true });
      reject(error);
    });
    child.once("exit", (code) => {
      void rm(directory, { recursive: true, force: true });
      if (code === 0) return resolve();
      reject(
        new Error(
          Buffer.concat(stderr).toString("utf8").trim() ||
            Buffer.concat(stdout).toString("utf8").trim() ||
            `Local SQL query failed (exit ${code}).`,
        ),
      );
    });
  });
}

async function main() {
  const values = readPublicEnv(await readFile(".env.local", "utf8"));
  assert(
    values.NEXT_PUBLIC_SUPABASE_URL &&
      values.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    "Local public Supabase configuration is missing.",
  );
  const anonymous = client(
    values.NEXT_PUBLIC_SUPABASE_URL,
    values.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  const owner = client(
    values.NEXT_PUBLIC_SUPABASE_URL,
    values.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  const staff = client(
    values.NEXT_PUBLIC_SUPABASE_URL,
    values.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  const suffix = Date.now();
  const signUp = async (label, target) => {
    const result = await target.auth.signUp({
      email: `elumi-membership-${label}-${suffix}@example.com`,
      password: "LocalMembershipPassphrase 123!",
    });
    assert(
      !result.error && result.data.user && result.data.session,
      `${label} sign-up failed.`,
    );
    return result.data.user.id;
  };
  const ownerId = await signUp("owner", owner);
  const staffId = await signUp("staff", staff);
  const providerId = "123e4567-e89b-12d3-a456-426614174000";
  const secondProviderId = "223e4567-e89b-12d3-a456-426614174000";
  await runLocalSql(
    `insert into public.providers (id, slug, name) values ('${providerId}', 'membership-provider-${suffix}', 'Membership Provider'), ('${secondProviderId}', 'membership-provider-two-${suffix}', 'Membership Provider Two');`,
  );
  await runLocalSql(
    `insert into public.provider_memberships (provider_id, profile_id, role) values ('${providerId}', '${ownerId}', 'owner'), ('${secondProviderId}', '${staffId}', 'staff');`,
  );

  const ownerRows = await owner
    .from("provider_memberships")
    .select("provider_id,profile_id,role,status");
  const staffRows = await staff
    .from("provider_memberships")
    .select("provider_id,profile_id,role,status");
  const anonRows = await anonymous
    .from("provider_memberships")
    .select("provider_id");
  assert(
    !ownerRows.error &&
      ownerRows.data?.length === 1 &&
      ownerRows.data[0].profile_id === ownerId,
    "Owner could not read own membership.",
  );
  assert(
    !staffRows.error &&
      staffRows.data?.length === 1 &&
      staffRows.data[0].profile_id === staffId,
    "Staff could not read own membership.",
  );
  assert(anonRows.error, "Anonymous membership read was not blocked.");

  const ownerInsert = await owner
    .from("provider_memberships")
    .insert({ provider_id: providerId, profile_id: ownerId, role: "staff" });
  const ownerUpdate = await owner
    .from("provider_memberships")
    .update({ status: "inactive" })
    .eq("provider_id", providerId);
  const ownerDelete = await owner
    .from("provider_memberships")
    .delete()
    .eq("provider_id", providerId);
  assert(
    ownerInsert.error && ownerUpdate.error && ownerDelete.error,
    "Authenticated membership mutation was not blocked.",
  );
  const anonInsert = await anonymous
    .from("provider_memberships")
    .insert({ provider_id: providerId, profile_id: ownerId, role: "staff" });
  const anonUpdate = await anonymous
    .from("provider_memberships")
    .update({ status: "inactive" })
    .eq("provider_id", providerId);
  const anonDelete = await anonymous
    .from("provider_memberships")
    .delete()
    .eq("provider_id", providerId);
  assert(
    anonInsert.error && anonUpdate.error && anonDelete.error,
    "Anonymous membership mutation was not blocked.",
  );

  await runLocalSql(
    `do $$ begin begin insert into public.provider_memberships (provider_id, profile_id, role) values ('${providerId}', '${staffId}', 'owner'); raise exception 'second active owner accepted'; exception when unique_violation then null; end; end $$;`,
  );
  await runLocalSql(
    `do $$ begin begin insert into public.provider_memberships (provider_id, profile_id, role) values ('${providerId}', '00000000-0000-0000-0000-000000000001', 'staff'); raise exception 'invalid profile accepted'; exception when foreign_key_violation then null; end; end $$;`,
  );
  await runLocalSql(
    `delete from public.providers where id in ('${providerId}', '${secondProviderId}');`,
  );
  const ownerAfterProviderDelete = await owner
    .from("provider_memberships")
    .select("provider_id")
    .eq("provider_id", providerId);
  assert(
    !ownerAfterProviderDelete.error &&
      ownerAfterProviderDelete.data?.length === 0,
    "Provider deletion did not cascade to memberships.",
  );
  await runLocalSql(`delete from public.profiles where id = '${staffId}';`);
  const staffAfterProfileDelete = await staff
    .from("provider_memberships")
    .select("profile_id")
    .eq("profile_id", staffId);
  assert(
    !staffAfterProfileDelete.error &&
      staffAfterProfileDelete.data?.length === 0,
    "Profile deletion did not cascade to memberships.",
  );
  console.log("Provider memberships RLS integration passed.");
}

main().catch((error) => {
  console.error(
    error instanceof Error
      ? error.message
      : "Provider memberships RLS integration failed.",
  );
  process.exitCode = 1;
});
