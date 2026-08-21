import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawn } from "node:child_process";

const email = process.argv[2];
if (!email || !/^[^@]+@[^@]+\.[^@]+$/u.test(email))
  throw new Error("A valid local test email is required.");
const directory = await mkdtemp(join(tmpdir(), "elumi-user-e2e-"));
const file = join(directory, "confirm.sql");
const safeEmail = email.replaceAll("'", "''");
await writeFile(
  file,
  `update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()) where email = '${safeEmail}';`,
  "utf8",
);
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
      : reject(new Error(`Local user confirmation failed with code ${code}.`)),
  );
});
await rm(directory, { recursive: true, force: true });
