import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";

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

function runPsql(sql) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      process.env.PSQL ?? "psql",
      [
        process.env.SUPABASE_DB_URL ??
          "postgresql://postgres:postgres@127.0.0.1:54322/postgres",
        "-v",
        "ON_ERROR_STOP=1",
        "-c",
        sql,
      ],
      { stdio: ["ignore", "pipe", "pipe"], windowsHide: true },
    );
    const stderr = [];
    child.stderr.on("data", (chunk) => stderr.push(chunk));
    child.once("error", reject);
    child.once("exit", (code) => {
      if (code === 0) resolve();
      else
        reject(
          new Error(
            Buffer.concat(stderr).toString("utf8").trim() || "psql failed.",
          ),
        );
    });
  });
}

async function signUp(supabase, label) {
  const email = `elumi-role-rls-${label}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
  const { data, error } = await supabase.auth.signUp({
    email,
    password: "LocalRolePassphrase 123!",
  });
  assert(
    !error && data.user && data.session,
    "Local sign-up did not return a session.",
  );
  return { client: supabase, userId: data.user.id };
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
  const userA = await signUp(
    client(
      values.NEXT_PUBLIC_SUPABASE_URL,
      values.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    ),
    "a",
  );
  const userB = await signUp(
    client(
      values.NEXT_PUBLIC_SUPABASE_URL,
      values.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    ),
    "b",
  );

  assert(
    /^[0-9a-f-]{36}$/iu.test(userA.userId) &&
      /^[0-9a-f-]{36}$/iu.test(userB.userId),
    "Unexpected local Auth UUID.",
  );
  await runPsql(
    `insert into public.platform_role_assignments (profile_id, role) values ('${userA.userId}', 'admin')`,
  );

  const own = await userA.client
    .from("platform_role_assignments")
    .select("profile_id,role");
  assert(
    !own.error &&
      own.data?.length === 1 &&
      own.data[0].profile_id === userA.userId,
    "Owner assignment read failed.",
  );
  const cross = await userB.client
    .from("platform_role_assignments")
    .select("profile_id,role");
  assert(
    !cross.error && cross.data?.length === 0,
    "Cross-user assignment read was not isolated.",
  );
  const anon = await anonymous
    .from("platform_role_assignments")
    .select("profile_id");
  assert(
    Boolean(anon.error) || anon.data?.length === 0,
    "Anonymous assignment access was not blocked.",
  );

  const positive = await userA.client.rpc("has_platform_role", {
    p_role: "admin",
  });
  const negative = await userB.client.rpc("has_platform_role", {
    p_role: "admin",
  });
  assert(
    !positive.error && positive.data === true,
    "Assigned predicate result was not true.",
  );
  assert(
    !negative.error && negative.data === false,
    "Unassigned predicate result was not false.",
  );

  await runPsql(`insert into public.platform_role_assignments (profile_id, role) values ('${userB.userId}', 'admin');
    delete from public.profiles where id = '${userB.userId}';
    do $$ begin
      if exists (select 1 from public.platform_role_assignments where profile_id = '${userB.userId}') then
        raise exception 'profile deletion did not cascade to assignments';
      end if;
    end $$;`);

  const insert = await userA.client
    .from("platform_role_assignments")
    .insert({ profile_id: userA.userId, role: "admin" });
  const update = await userA.client
    .from("platform_role_assignments")
    .update({ role: "admin" })
    .eq("profile_id", userA.userId);
  const remove = await userA.client
    .from("platform_role_assignments")
    .delete()
    .eq("profile_id", userA.userId);
  assert(
    insert.error && update.error && remove.error,
    "Authenticated assignment mutation was not blocked.",
  );

  await runPsql(`do $$ begin
    begin
      insert into public.platform_role_assignments (profile_id, role) values ('${userA.userId}', 'admin');
      raise exception 'duplicate assignment was accepted';
    exception when unique_violation then null;
    end;
    begin
      insert into public.platform_role_assignments (profile_id, role) values ('00000000-0000-0000-0000-000000000000', 'admin');
      raise exception 'invalid profile assignment was accepted';
    exception when foreign_key_violation then null;
    end;
  end $$;`);

  console.log("Authorization/RLS integration passed.");
}

main().catch((error) => {
  console.error(
    error instanceof Error
      ? error.message
      : "Authorization/RLS integration failed.",
  );
  process.exitCode = 1;
});
