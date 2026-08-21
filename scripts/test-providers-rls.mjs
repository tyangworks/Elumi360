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

async function runPsql(sql) {
  const tempDirectory = await mkdtemp(join(tmpdir(), "elumi-provider-"));
  const tempFile = join(tempDirectory, "query.sql");
  await writeFile(tempFile, sql, "utf8");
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
          tempFile,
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
      void rm(tempDirectory, { recursive: true, force: true });
      reject(error);
    });
    child.once("exit", (code) => {
      void rm(tempDirectory, { recursive: true, force: true });
      return code === 0
        ? resolve()
        : reject(
            new Error(
              Buffer.concat(stderr).toString("utf8").trim() ||
                Buffer.concat(stdout).toString("utf8").trim() ||
                "local SQL query failed.",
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
  const authenticated = client(
    values.NEXT_PUBLIC_SUPABASE_URL,
    values.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  const email = `elumi-provider-rls-${Date.now()}@example.com`;
  const signup = await authenticated.auth.signUp({
    email,
    password: "LocalProviderPassphrase 123!",
  });
  assert(
    !signup.error && signup.data.user && signup.data.session,
    "Local provider RLS sign-up failed.",
  );

  await runPsql(
    "insert into public.providers (slug, name, description, category, locality, status) values ('active-provider', 'Active Provider', null, null, null, 'active'), ('inactive-provider', 'Inactive Provider', null, null, null, 'inactive'), ('alpha-care', 'Alpha Care', 'Wellness support', 'Family Care', 'Toronto', 'active'), ('beta-wellness', 'Beta Wellness', 'Family services', 'Wellness', 'Ottawa', 'active');",
  );

  const publicActive = await anonymous
    .from("providers")
    .select("slug,status")
    .eq("slug", "active-provider");
  const publicInactive = await anonymous
    .from("providers")
    .select("slug,status")
    .eq("slug", "inactive-provider");
  const authActive = await authenticated
    .from("providers")
    .select("slug,status")
    .eq("slug", "active-provider");
  assert(
    !publicActive.error && publicActive.data?.length === 1,
    "Anonymous active provider read failed.",
  );
  assert(
    !publicInactive.error && publicInactive.data?.length === 0,
    "Inactive provider was publicly visible.",
  );
  assert(
    !authActive.error && authActive.data?.length === 1,
    "Authenticated active provider read failed.",
  );

  const exactName = await anonymous.rpc("search_public_providers", {
    p_query: "Alpha Care",
    p_category: "",
    p_locality: "",
    p_page: 1,
    p_page_size: 12,
  });
  assert(
    !exactName.error && exactName.data?.[0]?.slug === "alpha-care",
    "Exact-name provider search ranking failed.",
  );
  const categoryFilter = await anonymous.rpc("search_public_providers", {
    p_query: "",
    p_category: "wellness",
    p_locality: "",
    p_page: 1,
    p_page_size: 12,
  });
  assert(
    !categoryFilter.error &&
      categoryFilter.data?.length === 1 &&
      categoryFilter.data[0].slug === "beta-wellness",
    "Provider category filter failed.",
  );
  const wildcard = await anonymous.rpc("search_public_providers", {
    p_query: "%",
    p_category: "",
    p_locality: "",
    p_page: 1,
    p_page_size: 12,
  });
  assert(
    !wildcard.error && wildcard.data?.length === 0,
    "Search wildcard was not treated literally.",
  );

  const insert = await authenticated
    .from("providers")
    .insert({ slug: "not-allowed", name: "Not Allowed" });
  const update = await authenticated
    .from("providers")
    .update({ name: "Changed" })
    .eq("slug", "active-provider");
  const remove = await authenticated
    .from("providers")
    .delete()
    .eq("slug", "active-provider");
  assert(
    insert.error && update.error && remove.error,
    "Provider mutation was not blocked.",
  );

  const anonymousInsert = await anonymous
    .from("providers")
    .insert({ slug: "anonymous-not-allowed", name: "Not Allowed" });
  const anonymousUpdate = await anonymous
    .from("providers")
    .update({ name: "Changed anonymously" })
    .eq("slug", "active-provider");
  const anonymousRemove = await anonymous
    .from("providers")
    .delete()
    .eq("slug", "active-provider");
  assert(
    anonymousInsert.error && anonymousUpdate.error && anonymousRemove.error,
    "Anonymous provider mutation was not blocked.",
  );

  await runPsql(
    "do $$ begin begin insert into public.providers (slug, name) values ('Bad Slug', 'Invalid'); raise exception 'invalid slug accepted'; exception when check_violation then null; end; begin insert into public.providers (slug, name) values ('duplicate', 'One'), ('duplicate', 'Two'); raise exception 'duplicate slug accepted'; exception when unique_violation then null; end; end $$;",
  );
  console.log("Providers RLS integration passed.");
}

main().catch((error) => {
  console.error(
    error instanceof Error
      ? error.message
      : "Providers RLS integration failed.",
  );
  process.exitCode = 1;
});
