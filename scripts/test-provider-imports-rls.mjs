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
  const directory = await mkdtemp(join(tmpdir(), "elumi-import-"));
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
            "Local SQL query failed.",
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
  const admin = client(
    values.NEXT_PUBLIC_SUPABASE_URL,
    values.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  const nonAdmin = client(
    values.NEXT_PUBLIC_SUPABASE_URL,
    values.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  const anonymous = client(
    values.NEXT_PUBLIC_SUPABASE_URL,
    values.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  const suffix = Date.now();
  const signUp = async (label, target) => {
    const result = await target.auth.signUp({
      email: `elumi-import-${label}-${suffix}@example.com`,
      password: "LocalImportPassphrase 123!",
    });
    assert(
      !result.error && result.data.user && result.data.session,
      `${label} sign-up failed.`,
    );
    return result.data.user.id;
  };
  const adminId = await signUp("admin", admin);
  await signUp("non-admin", nonAdmin);
  await runLocalSql(
    `insert into public.platform_role_assignments (profile_id, role) values ('${adminId}', 'admin');`,
  );

  const invoke = (target, sourceRecordId, name, rawPayload = { name }) =>
    target.rpc("ingest_provider_import_record_result", {
      p_source_key: "local-crawler",
      p_source_run_id: `run-${suffix}`,
      p_source_record_id: sourceRecordId,
      p_source_url: "https://source.example/provider",
      p_raw_payload: Array.isArray(rawPayload) ? {} : rawPayload,
      p_normalized_slug: name
        ? name
            .toLowerCase()
            .replace(/[^a-z0-9]+/gu, "-")
            .replace(/^-+|-+$/gu, "")
        : "",
      p_normalized_name: name,
      p_description: "",
      p_category: "",
      p_locality: "",
      p_website_url: "",
      p_dedupe_key: name
        ? name
            .toLowerCase()
            .replace(/[^a-z0-9]+/gu, "-")
            .replace(/^-+|-+$/gu, "")
        : "",
      p_validation_errors: name
        ? []
        : ["invalid_name", "invalid_slug", "invalid_raw_payload"],
    });
  const first = await invoke(admin, "source-1", "North Star Centre");
  assert(
    !first.error && first.data?.outcome === "inserted",
    "Admin import failed.",
  );
  const repeat = await invoke(admin, "source-1", "North Star Centre");
  assert(
    !repeat.error && repeat.data?.outcome === "existing",
    "Repeated source record was not idempotent.",
  );
  const duplicate = await invoke(admin, "source-2", "North Star Centre");
  assert(
    !duplicate.error && duplicate.data?.status === "duplicate",
    "Duplicate import failed.",
  );
  const mixedValid = await invoke(
    admin,
    "mixed-valid",
    `Mixed Valid Provider ${suffix}`,
  );
  const mixedInvalid = await invoke(admin, "mixed-invalid", "");
  assert(
    !mixedValid.error &&
      mixedValid.data?.status === "pending" &&
      !mixedInvalid.error &&
      mixedInvalid.data?.status === "invalid",
    "Mixed valid/invalid import outcomes were not classified independently.",
  );
  const concurrent = await Promise.all([
    invoke(admin, "concurrent-source", "Concurrent Provider"),
    invoke(admin, "concurrent-source", "Concurrent Provider"),
  ]);
  assert(
    concurrent.every(
      (result) =>
        !result.error &&
        ["inserted", "existing"].includes(result.data?.outcome),
    ) && new Set(concurrent.map((result) => result.data?.outcome)).size === 2,
    "Concurrent replay was not idempotent.",
  );
  const invalid = await invoke(admin, "source-3", "", []);
  assert(
    !invalid.error && invalid.data?.status === "invalid",
    "Invalid import was not retained.",
  );
  const malformed = await admin.rpc("ingest_provider_import_record_result", {
    p_source_key: "x".repeat(121),
    p_source_run_id: "y".repeat(201),
    p_source_record_id: "z".repeat(201),
    p_source_url: "javascript:alert(1)",
    p_raw_payload: [],
    p_normalized_slug: "not a slug",
    p_normalized_name: " ",
    p_description: "d".repeat(2001),
    p_category: "c".repeat(121),
    p_locality: "l".repeat(161),
    p_website_url: "javascript:alert(1)",
    p_dedupe_key: "k".repeat(201),
    p_validation_errors: {},
  });
  assert(
    !malformed.error && malformed.data?.status === "invalid",
    "Malformed import was not retained as invalid.",
  );
  const sourceRecords = await admin.rpc("get_admin_import_records");
  const sourceUrl = (sourceRecords.data ?? []).find(
    (record) => record.id === first.data?.record_id,
  );
  assert(
    !sourceRecords.error &&
      sourceUrl?.source_url === "https://source.example/provider",
    "Imported source URL provenance was not retained.",
  );

  const nonAdminResult = await invoke(
    nonAdmin,
    "source-denied",
    "Denied Provider",
  );
  const anonymousResult = await invoke(
    anonymous,
    "source-anonymous",
    "Anonymous Provider",
  );
  assert(
    nonAdminResult.error && anonymousResult.error,
    "Non-admin or anonymous ingestion was allowed.",
  );

  const publicImported = await anonymous
    .from("providers")
    .select("slug")
    .eq("slug", "north-star-centre");
  const adminImportRows = await admin
    .from("provider_import_records")
    .select("id");
  const directMutation = await admin
    .from("provider_import_records")
    .delete()
    .eq("id", first.data?.record_id);
  assert(
    !publicImported.error && publicImported.data?.length === 0,
    "Imported Provider became public before review.",
  );
  assert(
    adminImportRows.error && directMutation.error,
    "Private import table grants were not blocked.",
  );

  await runLocalSql(
    `do $$ declare pending_count integer; duplicate_count integer; invalid_count integer; provider_count integer; provider_status text; linked_duplicate uuid; invalid_without_provider integer; begin select count(*) into pending_count from public.provider_import_records where status = 'pending'; select count(*) into duplicate_count from public.provider_import_records where status = 'duplicate'; select count(*) into invalid_count from public.provider_import_records where status = 'invalid'; select count(*) into invalid_without_provider from public.provider_import_records where status = 'invalid' and provider_id is null; select count(*) into provider_count from public.providers where slug = 'north-star-centre'; select status into provider_status from public.providers where slug = 'north-star-centre'; select provider_id into linked_duplicate from public.provider_import_records where source_record_id = 'source-2'; if pending_count <> 4 or duplicate_count <> 1 or invalid_count < 3 or invalid_without_provider <> invalid_count or provider_count <> 1 or provider_status <> 'inactive' or linked_duplicate is null then raise exception 'import state assertions failed'; end if; end $$;`,
  );
  console.log("Provider import RLS integration passed.");
}

main().catch((error) => {
  console.error(
    error instanceof Error
      ? error.message
      : "Provider import RLS integration failed.",
  );
  process.exitCode = 1;
});
