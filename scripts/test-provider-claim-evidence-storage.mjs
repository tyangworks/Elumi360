import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { resolve as resolvePath } from "node:path";

import { createClient } from "@supabase/supabase-js";

const BUCKET = "provider-claim-evidence";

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
  return new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      [
        resolvePath("node_modules/supabase/dist/supabase.js"),
        "db",
        "query",
        "--local",
        sql,
      ],
      { stdio: ["ignore", "pipe", "pipe"], windowsHide: true },
    );
    const stdout = [];
    const stderr = [];
    child.stdout.on("data", (chunk) => stdout.push(chunk));
    child.stderr.on("data", (chunk) => stderr.push(chunk));
    child.once("error", reject);
    child.once("exit", (code) => {
      if (code === 0) resolve();
      else
        reject(
          new Error(
            [
              Buffer.concat(stderr).toString("utf8").trim(),
              Buffer.concat(stdout).toString("utf8").trim(),
            ]
              .filter(Boolean)
              .join(" ") || `Local SQL query failed (${code}).`,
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

  const claimant = client(url, key);
  const other = client(url, key);
  const admin = client(url, key);
  const anonymous = client(url, key);
  const suffix = Date.now();
  const signUp = async (target, label) => {
    const result = await target.auth.signUp({
      email: `elumi-evidence-${label}-${suffix}@example.com`,
      password: "LocalEvidencePassphrase 123!",
    });
    assert(
      !result.error && result.data.user && result.data.session,
      `${label} sign-up failed.`,
    );
    return result.data.user.id;
  };
  const claimantId = await signUp(claimant, "claimant");
  const otherId = await signUp(other, "other");
  const adminId = await signUp(admin, "admin");
  const providerId = crypto.randomUUID();

  await localSql(
    `insert into public.platform_role_assignments (profile_id, role) values ('${adminId}', 'admin');`,
  );
  await localSql(
    `insert into public.providers (id, slug, name, status) values ('${providerId}', 'evidence-${suffix}', 'Evidence Provider', 'active');`,
  );
  await localSql(
    `insert into public.provider_memberships (provider_id, profile_id, role, status) values ('${providerId}', '${otherId}', 'owner', 'active');`,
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
  assert(
    !claimInsert.error && claimInsert.data?.id,
    "Evidence claim fixture failed.",
  );
  const claimId = claimInsert.data.id;
  const stalePath = `${claimId}/${crypto.randomUUID()}-abandoned.pdf`;
  await localSql(
    `insert into public.provider_claim_evidence_reservations (claim_id, claimant_profile_id, storage_path, expires_at) values ('${claimId}', '${claimantId}', '${stalePath}', now() - interval '1 minute');`,
  );
  const expired = await claimant.rpc(
    "get_expired_claim_evidence_reservations",
    { p_claim_id: claimId },
  );
  assert(
    !expired.error &&
      expired.data?.some((row) => row.storage_path === stalePath),
    "Expired evidence reservation was not surfaced for server-side cleanup.",
  );
  const staleRemoval = await claimant.storage.from(BUCKET).remove([stalePath]);
  assert(!staleRemoval.error, "Expired private evidence cleanup failed.");
  const staleRelease = await claimant.rpc("cleanup_provider_claim_evidence", {
    p_claim_id: claimId,
    p_storage_path: stalePath,
  });
  assert(!staleRelease.error, "Expired evidence reservation release failed.");
  const path = `${claimId}/${crypto.randomUUID()}-evidence.pdf`;
  const pdf = new Blob(["%PDF-1.4 evidence fixture"], {
    type: "application/pdf",
  });
  const upload = await claimant.storage
    .from(BUCKET)
    .upload(path, pdf, { contentType: "application/pdf" });
  assert(
    !upload.error,
    `Claimant evidence upload failed: ${upload.error?.message ?? "unknown"}`,
  );
  await localSql(
    `do $$ begin if exists (select 1 from public.provider_claim_evidence_reservations where storage_path = '${stalePath}') then raise exception 'Expired evidence reservation continued consuming a slot.'; end if; end $$;`,
  );
  const metadata = await claimant.from("provider_claim_evidence").insert({
    claim_id: claimId,
    claimant_profile_id: claimantId,
    storage_path: path,
    original_filename: "evidence.pdf",
    content_type: "application/pdf",
    size_bytes: pdf.size,
  });
  assert(!metadata.error, "Claimant evidence metadata insert failed.");

  const failedRetry = await claimant.storage
    .from(BUCKET)
    .upload(path, pdf, { contentType: "application/pdf", upsert: false });
  assert(
    failedRetry.error,
    "Duplicate evidence upload unexpectedly succeeded.",
  );
  const cleanupAfterFailedUpload = await claimant.rpc(
    "cleanup_provider_claim_evidence",
    { p_claim_id: claimId, p_storage_path: path },
  );
  assert(
    !cleanupAfterFailedUpload.error,
    "Failed evidence upload cleanup RPC was rejected.",
  );
  const removedAfterFailedUpload = await claimant.storage
    .from(BUCKET)
    .remove([path]);
  assert(
    !removedAfterFailedUpload.error,
    `Failed evidence upload left an undeletable storage object: ${removedAfterFailedUpload.error?.message ?? "unknown"}`,
  );
  const retryUpload = await claimant.storage
    .from(BUCKET)
    .upload(path, pdf, { contentType: "application/pdf", upsert: false });
  assert(!retryUpload.error, "Valid evidence retry could not reuse the slot.");
  const retryMetadata = await claimant.from("provider_claim_evidence").insert({
    claim_id: claimId,
    claimant_profile_id: claimantId,
    storage_path: path,
    original_filename: "evidence.pdf",
    content_type: "application/pdf",
    size_bytes: pdf.size,
  });
  assert(!retryMetadata.error, "Valid evidence retry metadata insert failed.");

  const claimantDownload = await claimant.storage.from(BUCKET).download(path);
  assert(!claimantDownload.error, "Claimant could not access own evidence.");
  const otherDownload = await other.storage.from(BUCKET).download(path);
  assert(otherDownload.error, "Unrelated account accessed claimant evidence.");
  const providerRelationshipDownload = await other.storage
    .from(BUCKET)
    .download(path);
  assert(
    providerRelationshipDownload.error,
    "Provider relationship exposed claim evidence.",
  );
  const anonymousDownload = await anonymous.storage.from(BUCKET).download(path);
  assert(anonymousDownload.error, "Anonymous evidence access was accepted.");

  const publicResponse = await fetch(
    `${url}/storage/v1/object/public/${BUCKET}/${path}`,
  );
  assert(
    !publicResponse.ok,
    "Evidence was exposed through a public object URL.",
  );

  const adminEvidence = await admin.rpc("get_admin_claim_evidence", {
    p_claim_id: claimId,
  });
  assert(
    !adminEvidence.error && adminEvidence.data?.length === 1,
    "Admin evidence metadata listing failed.",
  );
  const signed = await admin.storage.from(BUCKET).createSignedUrl(path, 300);
  assert(
    !signed.error && signed.data?.signedUrl,
    "Admin signed evidence access was not issued.",
  );
  const signedResponse = await fetch(signed.data.signedUrl);
  assert(
    signedResponse.ok,
    "Admin signed evidence URL could not retrieve private evidence.",
  );
  const nonAdminEvidence = await other.rpc("get_admin_claim_evidence", {
    p_claim_id: claimId,
  });
  assert(
    nonAdminEvidence.error,
    "Non-admin evidence metadata access was accepted.",
  );

  const invalidType = await claimant.storage
    .from(BUCKET)
    .upload(
      `${claimId}/${crypto.randomUUID()}-bad.txt`,
      new Blob(["bad"], { type: "text/plain" }),
      { contentType: "text/plain" },
    );
  assert(invalidType.error, "Disallowed evidence MIME type was accepted.");
  const oversized = await claimant.storage
    .from(BUCKET)
    .upload(
      `${claimId}/${crypto.randomUUID()}-large.pdf`,
      new Blob([new Uint8Array(5242881)], { type: "application/pdf" }),
      { contentType: "application/pdf" },
    );
  assert(oversized.error, "Oversized evidence was accepted.");

  const concurrentUploads = await Promise.all(
    ["concurrent-a", "concurrent-b", "concurrent-c"].map((label) =>
      claimant.storage
        .from(BUCKET)
        .upload(`${claimId}/${crypto.randomUUID()}-${label}.pdf`, pdf, {
          contentType: "application/pdf",
        }),
    ),
  );
  assert(
    concurrentUploads.filter((result) => !result.error).length === 2,
    `Concurrent evidence uploads did not reserve one bounded slot atomically: ${JSON.stringify(concurrentUploads)}`,
  );
  const listedAfterConcurrency = await claimant.storage
    .from(BUCKET)
    .list(claimId);
  assert(
    !listedAfterConcurrency.error && listedAfterConcurrency.data?.length === 3,
    "Concurrent evidence uploads exceeded the expected bounded object count.",
  );
  const overflow = await claimant.storage
    .from(BUCKET)
    .upload(`${claimId}/${crypto.randomUUID()}-overflow.pdf`, pdf, {
      contentType: "application/pdf",
    });
  assert(overflow.error, "Fourth evidence object was unexpectedly accepted.");
  const fourth = await claimant.storage
    .from(BUCKET)
    .upload(`${claimId}/${crypto.randomUUID()}-extra-4.pdf`, pdf, {
      contentType: "application/pdf",
    });
  assert(
    fourth.error,
    "Fourth evidence object exceeded the per-claim count bound.",
  );

  await localSql(`delete from public.providers where id = '${providerId}';`);
  console.log("Provider claim evidence storage security integration passed.");
}

main().catch((error) => {
  console.error(
    error instanceof Error
      ? error.message
      : "Provider claim evidence storage integration failed.",
  );
  process.exitCode = 1;
});
