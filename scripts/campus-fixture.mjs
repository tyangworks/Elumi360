import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const host = "http://127.0.0.1:3100";
const db = "elumi-enroll-db";
assert.equal(process.env.MERCHANT_LOCAL_TEST, "isolated");
assert.equal(
  execFileSync("podman", ["inspect", "-f", "{{.HostConfig.NetworkMode}}", db], {
    encoding: "utf8",
  }).trim(),
  "none",
);
const executeSql = (q) =>
  execFileSync(
    "podman",
    [
      "exec",
      "-i",
      db,
      "psql",
      "-XAtq",
      "-U",
      "supabase_admin",
      "-d",
      "postgres",
      "-v",
      "ON_ERROR_STOP=1",
    ],
    { input: q, encoding: "utf8" },
  ).trim();
// Only retry a transport failure before the container command can start.
function sql(query) {
  try {
    return executeSql(query);
  } catch (error) {
    if (!String(error.stderr).includes("ssh: handshake failed")) throw error;
    console.warn("Retrying Podman after SSH handshake failure");
    return executeSql(query);
  }
}
const run = randomUUID().slice(0, 8);
const org = randomUUID();
const pw = randomUUID();
const browser = await chromium.launch();
const field = (p, n) => p.locator('[name="' + n + '"]');
const button = (p, name) => p.getByRole("button", { name, exact: true });
const email = (role) => "claim-check-" + run + "-" + role + "@example.org";
const family = "/account/family";

async function signup(role) {
  const p = await browser.newPage({ baseURL: host });
  p.setDefaultTimeout(20000);
  p.on("dialog", (d) => d.accept());
  await p.goto("/sign-up?next=" + encodeURIComponent(family));
  await field(p, "email").fill(email(role));
  await field(p, "password").fill(pw);
  await field(p, "confirmPassword").fill(pw);
  await p.locator("form:has(input[name=password]) button[type=submit]").click();
  await p.waitForURL(host + family);
  assert.equal(
    sql(
      "select count(*) from auth.users where email='" +
        email(role) +
        "' and email_confirmed_at is not null",
    ),
    "1",
  );
  if (role !== "owner") {
    await p.locator("#child-name").fill("Alex");
    await button(p, "Save Child Profile").click();
    await p.getByRole("heading", { name: "Alex", exact: true }).waitFor();
  }
  return p;
}
const [north, south, music, art, a, b, c] = Array.from({ length: 7 }, () =>
  randomUUID(),
);
const code = "ID" + run;
async function fixture() {
  const owner = await signup("owner"),
    parent = await signup("parent"),
    other = await signup("other");

  sql(`begin;
 insert into providers(id,slug,name,status) values('${org}','academy-${run}','Academy ${run}','active');
 insert into provider_memberships(provider_id,profile_id,role) select '${org}',id,'owner' from auth.users where email='${email("owner")}';
 insert into locations(id,provider_id,name) values ('${north}','${org}','North ${run}'),('${south}','${org}','South ${run}');
 insert into programs(id,provider_id,activity_category_id,slug,title_en,title_zh,status)
 select id::uuid,'${org}',(select id from activity_categories limit 1),lower(title)||'-${run}',title,title,'published' from (values('${music}','Music'),('${art}','Art')) v(id,title);
 insert into sessions(id,program_id,slug,title_en,title_zh,status) values
 ('${a}','${music}','a-${run}','Piano A','A','published'),('${b}','${art}','b-${run}','Art B','B','published'),('${c}','${music}','c-${run}','Piano C','C','published');
 insert into session_locations(session_id,location_id) values('${a}','${north}'),('${b}','${north}'),('${c}','${south}');commit;`);

  return { owner, parent, other, north, south, a, b, c, org, code };
}
export { signup, fixture, sql, field, button, browser, email };
