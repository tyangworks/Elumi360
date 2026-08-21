import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawn } from "node:child_process";

const email = process.argv[2];
if (!email || !/^[^@]+@[^@]+\.[^@]+$/u.test(email))
  throw new Error("A valid local test email is required.");
const directory = await mkdtemp(join(tmpdir(), "elumi-admin-e2e-"));
const file = join(directory, "assign.sql");
const safeEmail = email.replaceAll("'", "''");
const sql = `with confirmed as (update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()) where email = '${safeEmail}' returning id) insert into public.platform_role_assignments (profile_id, role) select id, 'admin' from confirmed on conflict do nothing;`;
await writeFile(file, sql, "utf8");
await new Promise((resolvePromise, reject) => {
  const child = spawn(
    process.execPath,
    [
      resolve("node_modules/supabase/dist/supabase.js"),
      "db",
      "query",
      "--local",
      "--file",
      file,
    ],
    { stdio: "inherit", windowsHide: true },
  );
  child.once("error", reject);
  child.once("exit", (code) =>
    code === 0
      ? resolvePromise()
      : reject(new Error(`Local admin assignment failed with code ${code}.`)),
  );
});
await rm(directory, { recursive: true, force: true });
