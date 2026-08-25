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
    const stdout = [];
    const child = spawn(command, args, {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
      shell: false,
    });
    child.stdout.on("data", (chunk) => stdout.push(chunk));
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
              Buffer.concat(stdout).toString("utf8").trim() ||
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
      relationship_declaration:
        "I represent this Provider and can provide supporting evidence.",
    })
    .select(
      "id,provider_id,claimant_profile_id,status,relationship_declaration,created_at,updated_at",
    )
    .single();
  assert(
    !ownerInsert.error,
    `Claim owner could not submit a pending claim: ${JSON.stringify(ownerInsert.error)}`,
  );
  const duplicate = await owner.from("provider_claim_requests").insert({
    provider_id: providerId,
    claimant_profile_id: ownerId,
    status: "pending",
    relationship_declaration:
      "I represent this Provider and can provide supporting evidence.",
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
  const privateColumns = await owner
    .from("provider_claim_requests")
    .select("internal_note,reviewed_by");
  assert(
    privateColumns.error,
    "Claimant could read admin-only claim review columns.",
  );
  const evidenceRows = await owner.from("provider_claim_evidence").insert(
    [1, 2, 3].map((index) => ({
      claim_id: ownerInsert.data.id,
      claimant_profile_id: ownerId,
      storage_path: `${ownerInsert.data.id}/fixture-${index}.pdf`,
      original_filename: `fixture-${index}.pdf`,
      content_type: "application/pdf",
      size_bytes: 100,
    })),
  );
  assert(
    !evidenceRows.error,
    "Bounded evidence fixture could not be inserted.",
  );
  const fourthEvidence = await owner.from("provider_claim_evidence").insert({
    claim_id: ownerInsert.data.id,
    claimant_profile_id: ownerId,
    storage_path: `${ownerInsert.data.id}/fixture-4.pdf`,
    original_filename: "fixture-4.pdf",
    content_type: "application/pdf",
    size_bytes: 100,
  });
  assert(fourthEvidence.error, "Fourth claim evidence row was accepted.");
  await localSql(
    `update public.provider_claim_requests set status = 'needs_information', decision_reason = 'Please provide current evidence.' where id = '${ownerInsert.data.id}';`,
  );
  const resubmission = await owner.rpc("resubmit_provider_claim_request", {
    p_claim_id: ownerInsert.data.id,
    p_relationship_declaration:
      "I represent this Provider and can provide updated supporting evidence.",
    p_applicant_note: "The requested evidence is attached to this claim.",
  });
  assert(
    !resubmission.error && resubmission.data === ownerInsert.data.id,
    `Claimant resubmission did not update the same claim: ${JSON.stringify(resubmission.error)}`,
  );
  const resubmittedRow = await owner
    .from("provider_claim_requests")
    .select("id,status,applicant_note")
    .eq("id", ownerInsert.data.id)
    .single();
  assert(
    !resubmittedRow.error &&
      resubmittedRow.data?.id === ownerInsert.data.id &&
      resubmittedRow.data.status === "pending" &&
      resubmittedRow.data.applicant_note ===
        "The requested evidence is attached to this claim.",
    "Claim resubmission did not preserve the claimant-visible update.",
  );
  const unauthorizedResubmission = await other.rpc(
    "resubmit_provider_claim_request",
    {
      p_claim_id: ownerInsert.data.id,
      p_relationship_declaration:
        "I should not be able to update another claimant's request.",
    },
  );
  assert(
    unauthorizedResubmission.error,
    "Another claimant could resubmit the Provider claim.",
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
    relationship_declaration:
      "I represent this Provider and can provide supporting evidence.",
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
