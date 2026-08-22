import { createClient } from "@supabase/supabase-js";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";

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

async function main() {
  const env = envValues(await readFile(".env.local", "utf8"));
  const client = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const suffix = Date.now();
  const admin = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
  const member = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
  const signUp = async (target, label) => {
    const result = await target.auth.signUp({
      email: "elumi-taxonomy-rls-" + label + "-" + suffix + "@example.com",
      password: "LocalTaxonomyPassphrase 123!",
    });
    assert(
      !result.error && result.data.user && result.data.session,
      label + " sign-up failed.",
    );
    return result.data.user.id;
  };
  const adminId = await signUp(admin, "admin");
  await signUp(member, "member");
  execFileSync(
    process.execPath,
    [
      "node_modules/supabase/dist/supabase.js",
      "db",
      "query",
      "--local",
      "insert into public.platform_role_assignments (profile_id, role) values ('" +
        adminId +
        "', 'admin');",
    ],
    { stdio: "ignore" },
  );
  const categories = await client
    .from("activity_categories")
    .select("slug")
    .eq("slug", "arts");
  const assignments = await client
    .from("provider_activity_categories")
    .select("provider_id")
    .eq("activity_category_id", "88888888-8888-4888-8888-888888888888");
  const publicBrowse = await client.rpc(
    "get_public_providers_for_activity_category",
    { p_slug: "arts" },
  );
  const publicAliases = await client.from("taxonomy_aliases").select("alias");
  const aliasSearch = await client.rpc("search_public_providers", {
    p_query: "art classes",
    p_category: "",
    p_locality: "",
    p_page: 1,
    p_page_size: 12,
  });
  const anonymousWrite = await client.from("activity_categories").insert({
    code: "anonymous_probe",
    slug: "anonymous-probe",
    name_en: "Anonymous probe",
    name_zh: "匿名测试",
  });
  const adminAliases = await admin.from("taxonomy_aliases").select("alias");
  const memberAliases = await member.from("taxonomy_aliases").select("alias");
  const memberWrite = await member.from("activity_categories").insert({
    code: "member_probe_" + suffix,
    slug: "member-probe-" + suffix,
    name_en: "Member probe",
    name_zh: "成员测试",
  });
  const adminInsert = await admin
    .from("activity_categories")
    .insert({
      code: "immutable_probe_" + suffix,
      slug: "immutable-probe-" + suffix,
      name_en: "Immutable probe",
      name_zh: "不可变测试",
    })
    .select("id")
    .single();
  const adminIdentityUpdate = adminInsert.data
    ? await admin
        .from("activity_categories")
        .update({ code: "immutable_changed_" + suffix })
        .eq("id", adminInsert.data.id)
    : { error: new Error("fixture insert failed") };
  assert(
    !categories.error && categories.data?.length === 1,
    "Public category read failed.",
  );
  assert(
    !assignments.error &&
      assignments.data?.some(
        (item) => item.provider_id === "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      ),
    "Public canonical assignment read failed.",
  );
  assert(
    !publicBrowse.error &&
      publicBrowse.data?.some((item) => item.slug === "maple-arts-studio"),
    "Public canonical category browse failed.",
  );
  assert(
    publicAliases.error,
    "Internal taxonomy aliases were publicly readable.",
  );
  assert(
    !aliasSearch.error &&
      aliasSearch.data?.some((item) => item.slug === "maple-arts-studio"),
    "Canonical search did not use the governed alias.",
  );
  assert(anonymousWrite.error, "Anonymous taxonomy write was not blocked.");
  assert(
    !adminAliases.error && adminAliases.data?.length,
    "Admin could not manage aliases.",
  );
  assert(
    memberAliases.error || memberAliases.data?.length === 0,
    "Non-admin alias metadata was exposed.",
  );
  assert(memberWrite.error, "Non-admin taxonomy write was accepted.");
  assert(
    adminInsert.data?.id && !adminInsert.error,
    "Admin taxonomy fixture insert failed.",
  );
  assert(adminIdentityUpdate.error, "Canonical taxonomy identity was mutable.");
  console.log("Taxonomy public RLS and canonical browse boundary passed.");
}

main().catch((error) => {
  console.error(
    error instanceof Error ? error.message : "Taxonomy RLS integration failed.",
  );
  process.exitCode = 1;
});
