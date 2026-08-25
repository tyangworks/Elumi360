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
  const directory = await mkdtemp(join(tmpdir(), "elumi-admin-"));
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
    child.once("error", reject);
    child.once("exit", (code) => {
      void rm(directory, { recursive: true, force: true });
      if (code === 0) resolve();
      else
        reject(
          new Error(
            `Local SQL query failed with exit code ${code}: ${Buffer.concat(stderr).toString("utf8").trim()} ${Buffer.concat(stdout).toString("utf8").trim()}`,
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
  const admin = client(url, key);
  const claimant = client(url, key);
  const other = client(url, key);
  const anonymous = client(url, key);
  const suffix = Date.now();
  const signUp = async (target, label) => {
    const result = await target.auth.signUp({
      email: `elumi-admin-${label}-${suffix}@example.com`,
      password: "LocalAdminPassphrase 123!",
    });
    assert(
      !result.error && result.data.user && result.data.session,
      `${label} sign-up failed.`,
    );
    return result.data.user.id;
  };
  const adminId = await signUp(admin, "admin");
  const claimantId = await signUp(claimant, "claimant");
  const otherId = await signUp(other, "other");
  await localSql(
    `insert into public.platform_role_assignments (profile_id, role) values ('${adminId}', 'admin');`,
  );

  const imported = await admin.rpc("ingest_provider_import_record", {
    p_source_key: "admin-rls",
    p_source_run_id: `run-${suffix}`,
    p_source_record_id: "record-1",
    p_source_url: "https://example.test/provider",
    p_raw_payload: { name: "Imported Admin Provider" },
    p_normalized_slug: `imported-admin-${suffix}`,
    p_normalized_name: "Imported Admin Provider",
    p_description: "",
    p_category: "",
    p_locality: "",
    p_website_url: "",
    p_dedupe_key: `imported-admin-${suffix}`,
    p_validation_errors: [],
  });
  assert(!imported.error && imported.data, "Admin import fixture failed.");
  const recordId = imported.data;
  const recordResult = await admin.rpc("get_admin_import_records");
  const record = {
    error: recordResult.error,
    data: recordResult.data?.find((item) => item.id === recordId),
  };
  assert(
    !record.error &&
      record.data?.status === "pending" &&
      record.data.provider_id &&
      record.data.source_key === "admin-rls" &&
      record.data.source_run_id === `run-${suffix}`,
    "Pending import was not reviewable.",
  );
  const providerId = record.data.provider_id;

  const nonAdminImports = await other
    .from("provider_import_records")
    .select("id");
  const nonAdminClaims = await other
    .from("provider_claim_requests")
    .select("id");
  const anonymousImports = await anonymous
    .from("provider_import_records")
    .select("id");
  assert(nonAdminImports.error, "Non-admin import rows were exposed.");
  assert(
    nonAdminClaims.error || nonAdminClaims.data?.length === 0,
    "Non-admin claim rows were exposed.",
  );
  assert(anonymousImports.error, "Anonymous import read was not blocked.");
  const nonAdminPublish = await other.rpc("publish_provider_import_record", {
    p_record_id: recordId,
  });
  const anonymousPublish = await anonymous.rpc(
    "publish_provider_import_record",
    { p_record_id: recordId },
  );
  assert(
    nonAdminPublish.error && anonymousPublish.error,
    "Non-admin publication was accepted.",
  );

  const published = await admin.rpc("publish_provider_import_record", {
    p_record_id: recordId,
  });
  assert(
    !published.error,
    `Admin publication failed: ${published.error?.message ?? "unknown"}`,
  );
  const publicProvider = await anonymous
    .from("providers")
    .select("status")
    .eq("id", providerId)
    .single();
  assert(
    !publicProvider.error && publicProvider.data?.status === "active",
    "Published Provider is not public.",
  );

  const claimInsert = await claimant
    .from("provider_claim_requests")
    .insert({
      provider_id: providerId,
      claimant_profile_id: claimantId,
      status: "pending",
      relationship_declaration:
        "I represent this Provider and can provide supporting evidence.",
    })
    .select("id")
    .single();
  assert(!claimInsert.error && claimInsert.data?.id, "Claim fixture failed.");
  const claimId = claimInsert.data.id;
  const claimSubmissionAudit = await admin.rpc("get_admin_audit_events", {
    p_action: "claim_review",
    p_target_type: "claim",
    p_limit: 100,
  });
  assert(
    !claimSubmissionAudit.error &&
      !claimSubmissionAudit.data?.some((event) => event.target_id === claimId),
    "Claimant submission was recorded as an admin claim review.",
  );
  const adminClaims = await admin
    .from("provider_claim_requests")
    .select("id,status")
    .eq("id", claimId)
    .single();
  assert(
    adminClaims.error || !adminClaims.data,
    "Admin direct claim table read was not blocked.",
  );
  const adminClaimRows = await admin.rpc("get_admin_claim_requests");
  assert(
    !adminClaimRows.error &&
      adminClaimRows.data?.some(
        (item) => item.id === claimId && item.status === "pending",
      ),
    "Admin could not read pending claim through the scoped RPC.",
  );
  const adminEvidence = await admin.rpc("get_admin_claim_evidence", {
    p_claim_id: claimId,
  });
  const nonAdminEvidence = await other.rpc("get_admin_claim_evidence", {
    p_claim_id: claimId,
  });
  assert(!adminEvidence.error, "Admin evidence listing RPC failed.");
  assert(nonAdminEvidence.error, "Non-admin evidence listing was accepted.");
  const otherClaims = await other.from("provider_claim_requests").select("id");
  assert(
    !otherClaims.error && otherClaims.data?.length === 0,
    "Non-admin claim rows were exposed.",
  );

  const rejectedClaim = await admin.rpc("review_provider_claim_request", {
    p_claim_id: claimId,
    p_decision: "reject",
  });
  assert(!rejectedClaim.error, "Admin claim rejection failed.");
  const rejectedMembership = await admin
    .from("provider_memberships")
    .select("profile_id")
    .eq("provider_id", providerId);
  assert(
    !rejectedMembership.error && rejectedMembership.data?.length === 0,
    "Rejected claim created membership.",
  );

  const approvedInsert = await claimant
    .from("provider_claim_requests")
    .insert({
      provider_id: providerId,
      claimant_profile_id: claimantId,
      status: "pending",
      relationship_declaration:
        "I represent this Provider and can provide supporting evidence.",
    })
    .select("id")
    .single();
  assert(
    !approvedInsert.error && approvedInsert.data?.id,
    "Second claim fixture failed.",
  );
  const approved = await admin.rpc("review_provider_claim_request", {
    p_claim_id: approvedInsert.data.id,
    p_decision: "approve",
  });
  assert(!approved.error, "Admin claim approval failed.");
  const owner = await claimant
    .from("provider_memberships")
    .select("profile_id,role,status")
    .eq("provider_id", providerId)
    .single();
  assert(
    !owner.error &&
      owner.data?.profile_id === claimantId &&
      owner.data.role === "owner" &&
      owner.data.status === "active",
    "Approved claim did not create owner membership.",
  );

  const unauthorisedReview = await other.rpc("review_provider_claim_request", {
    p_claim_id: approvedInsert.data.id,
    p_decision: "reject",
  });
  assert(unauthorisedReview.error, "Non-admin claim review was accepted.");
  const adminAudit = await admin.rpc("get_admin_audit_events", {
    p_action: null,
    p_target_type: null,
    p_limit: 100,
  });
  assert(
    !adminAudit.error &&
      adminAudit.data?.some(
        (event) =>
          event.target_type === "provider" && event.target_id === providerId,
      ),
    "Material provider operations were not recorded in the audit ledger.",
  );
  const claimReviewAudit = await admin.rpc("get_admin_audit_events", {
    p_action: "claim_review",
    p_target_type: "claim",
    p_limit: 100,
  });
  assert(
    !claimReviewAudit.error &&
      claimReviewAudit.data?.some(
        (event) => event.target_id === approvedInsert.data.id,
      ),
    "Admin claim review was not recorded in the audit ledger.",
  );
  const exportAudit = await admin.rpc("record_admin_audit_event", {
    p_action: "export",
    p_target_type: "provider",
    p_outcome: "success",
    p_summary: {
      count: 1,
      filtered: true,
      status: "active",
      secret: "redact-me",
    },
  });
  assert(!exportAudit.error && exportAudit.data, "Export audit write failed.");
  const exportAuditRows = await admin.rpc("get_admin_audit_events", {
    p_action: "export",
    p_target_type: "provider",
    p_limit: 10,
  });
  assert(
    !exportAuditRows.error &&
      !JSON.stringify(exportAuditRows.data).includes("redact-me"),
    "Audit writer retained an unsafe summary field.",
  );
  const adminAuditTable = await admin.from("admin_audit_events").select("id");
  const otherAuditTable = await other.from("admin_audit_events").select("id");
  assert(adminAuditTable.error, "Admin audit table was directly readable.");
  assert(otherAuditTable.error, "Non-admin audit rows were exposed.");
  await localSql(`delete from public.providers where id = '${providerId}';`);
  await localSql(`delete from public.profiles where id = '${otherId}';`);
  console.log("Admin operations RLS integration passed.");
}

main().catch((error) => {
  console.error(
    error instanceof Error
      ? error.message
      : "Admin operations RLS integration failed.",
  );
  process.exitCode = 1;
});
