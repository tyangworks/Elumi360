import { bookingJourney } from "./test-booking-journey.mjs";
import { chromium, expect } from "@playwright/test";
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
let stage = "",
  page;
async function signup(role) {
  stage = "signup " + role;
  const p = (page = await browser.newPage({ baseURL: host }));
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
try {
  const owner = await signup("owner"),
    parent = await signup("parent"),
    other = await signup("other");
  stage = "fixture";
  sql(`begin;
 insert into providers(id,slug,name,status) values('${org}','academy-${run}','Academy ${run}','active');
 insert into provider_memberships(provider_id,profile_id,role) select '${org}',id,'owner' from auth.users where email='${email("owner")}';
 insert into locations(id,provider_id,name) values ('${north}','${org}','North ${run}'),('${south}','${org}','South ${run}');
 insert into programs(id,provider_id,activity_category_id,slug,title_en,title_zh,status)
 select id::uuid,'${org}',(select id from activity_categories limit 1),lower(title)||'-${run}',title,title,'published' from (values('${music}','Music'),('${art}','Art')) v(id,title);
 insert into sessions(id,program_id,slug,title_en,title_zh,status) values
 ('${a}','${music}','a-${run}','Piano A','A','published'),('${b}','${art}','b-${run}','Art B','B','published'),('${c}','${music}','c-${run}','Piano C','C','published');
 insert into session_locations(session_id,location_id) values('${a}','${north}'),('${b}','${north}'),('${c}','${south}');commit;`);
  stage = "import";
  page = owner;
  const path = "/provider/campus?site=" + north + "&group=" + a;
  await owner.goto(path);
  await owner.getByText("Import students", { exact: true }).click();
  await owner.locator("input[type=file]").setInputFiles({
    name: "students.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("code,name,credits\r\n" + code + ",Learner,4"),
  });
  await button(owner, "Confirm import").click();
  const row = owner.locator('[data-code="' + code + '"]'),
    panel = row.locator("details").filter({ hasText: "Enrollment options" });
  await panel.locator(":scope > summary").click();
  stage = "invite";
  await field(panel, "email").fill(email("parent"));
  await button(panel, "Create code").click();
  const token = panel.locator("[data-claim-code]");
  await token.waitFor();
  const first = await token.innerText();
  await field(panel, "email").fill(email("parent"));
  await button(panel, "Replace code").click();
  await expect
    .poll(
      async () => (await token.count()) && (await token.innerText()) !== first,
    )
    .toBe(true);
  const valid = await token.innerText();
  async function claim(p, key, ok = false) {
    page = p;
    const form = p.locator("#claims form");
    await field(form, "code").fill(key);
    await field(form, "child").selectOption({ index: 1 });
    await button(form, "Review and claim").click();
    await expect(form).toContainText(
      ok ? "Linked successfully" : "Check the code",
      { timeout: 15000 },
    );
  }
  stage = "old code";
  await claim(parent, first);
  stage = "wrong parent";
  await claim(other, valid);
  stage = "link";
  await claim(parent, valid, true);
  stage = "replay";
  await claim(parent, valid);
  stage = "join";
  page = owner;
  await owner.reload();
  await panel.locator(":scope > summary").click();
  await field(panel, "destination").selectOption(north + "/" + b);
  await field(panel, "units").fill("8");
  await button(panel, "Add class").click();
  await expect(panel).toContainText("Saved", { timeout: 15000 });
  await owner.reload();
  await panel.locator(":scope > summary").click();
  await field(panel, "destination").selectOption(north + "/" + b);
  await button(panel, "Add class").click();
  await expect(panel).toContainText("Already enrolled", { timeout: 15000 });
  stage = "schedule";
  await owner.getByText("Schedule imported class", { exact: true }).click();
  await field(owner, "start").fill(
    sql("select to_char(now()+interval '10 days','YYYY-MM-DD')||'T13:00'"),
  );
  await button(owner, "Schedule class").click();
  const lessonQuery =
    "select slot from campus_entries join campus_students s on s.id=student where s.code='" +
    code +
    "'";
  await expect.poll(() => sql(lessonQuery), { timeout: 15000 }).toBeTruthy();
  const lesson = sql(lessonQuery);
  await owner.goto(path + "&slot=" + lesson);
  await panel.locator(":scope > summary").click();
  await expect(button(panel, "Transfer with balance")).toBeDisabled();
  stage = "database safeguards";
  sql(`begin;
 do $guard$
 declare student_row campus_students; test_slot uuid;
 begin
 perform set_config('request.jwt.claim.sub',(select id::text from auth.users where email='${email("owner")}'),true);
 select * into strict student_row from campus_students where code='${code}' and class_id='${a}';
 begin
 perform enroll_imported(student_row.id,student_row.revision::text,'${south}','${c}','transfer',0);
 raise exception 'pending bypass';exception when sqlstate 'P0022' then null;end;
 begin
 perform campus_change('${north}','${b}','schedule',jsonb_build_object('start',(select to_char(starts_at at time zone 'America/Toronto','YYYY-MM-DD"T"HH24:MI') from occurrences where id='${lesson}'),'minutes',45));
 raise exception 'schedule overlap';exception when exclusion_violation then null;end;
 select * into strict student_row from campus_students where code='${code}' and class_id='${b}';
 begin
 perform campus_move('${north}','${b}','${south}','${c}',array[student_row.id]);
 raise exception 'bulk bypass';exception when sqlstate 'P0023' then null;end;
 begin
 perform enroll_imported(student_row.id,student_row.revision::text,'${south}','${c}','transfer',0);
 raise exception 'cross-program transfer';exception when sqlstate 'P0021' then null;end;
 perform campus_change('${north}','${b}','schedule',jsonb_build_object('start',to_char(now()+interval '20 days','YYYY-MM-DD')||'T15:00','minutes',45));
 select slot into strict test_slot from campus_entries where student=student_row.id;
 begin
 update occurrences set starts_at=(select starts_at from occurrences where id='${lesson}'),ends_at=(select ends_at from occurrences where id='${lesson}') where id=test_slot;
 raise exception 'reschedule overlap';exception when exclusion_violation then null;end;
 end $guard$;
 rollback;`);
  sql(
    "update occurrences set starts_at=now()-interval '30 minutes',ends_at=now()+interval '30 minutes' where id='" +
      lesson +
      "'",
  );
  stage = "attendance";
  await owner.reload();
  await button(row, "Present").click();
  await expect(row).toContainText("Remaining 3", { timeout: 15000 });
  stage = "transfer";
  await panel.locator(":scope > summary").click();
  await field(panel, "destination").selectOption(south + "/" + c);
  await button(panel, "Transfer with balance").click();
  await expect(row).toHaveCount(0, { timeout: 15000 });
  stage = "balance and history";
  page = parent;
  await parent.reload();
  const cards = parent.locator("#claims article");
  await expect(cards).toHaveCount(2);
  const moved = cards.filter({ hasText: "Piano C" });
  await expect(moved).toContainText("Remaining 3");
  await expect(moved).toContainText("Piano A · present -1");
  await expect(cards.filter({ hasText: "Art B" })).toContainText("Remaining 8");
  await other.reload();
  await expect(other.locator("#claims article")).toHaveCount(0);
  stage = "online enrollment";
  const online = randomUUID();
  sql(`begin;
  update sessions set price_cents=0,currency='CAD' where id='${b}';
  insert into occurrences(id,session_id,location_id,starts_at,ends_at,timezone) values('${online}','${b}','${north}',now()+interval '25 days',now()+interval '25 days 1 hour','America/Toronto');
  insert into occurrence_inventory(occurrence_id,capacity) values('${online}',5);
  do $enroll$
  declare uid uuid; kid uuid; q record; saved enrollments;
  begin
    select id into strict uid from auth.users where email='${email("parent")}';
    select id into strict kid from family_children where profile_id=uid;
    perform set_config('request.jwt.claim.sub',uid::text,true);
    select * into strict q from enrollment_quote('${online}');
    saved:=submit_reviewed_enrollment(gen_random_uuid(),'${online}',kid::text,1,'',0,'CAD',q.starts_at,q.ends_at,false);
    if saved.status<>'confirmed' then raise exception 'Not confirmed';end if;
  end $enroll$;
  commit;`);
  stage = "share";
  await field(parent, "kid").selectOption({ index: 1 });
  await field(parent, "guardian").fill(email("other"));
  await button(parent, "Invite guardian").click();
  await expect(parent.locator("#guardians")).toContainText("Pending", {
    timeout: 15000,
  });
  await other.reload();
  await expect(other.locator("#claims article")).toHaveCount(0);
  await button(other, "Accept invite").click();
  await expect(other.locator("#claims article")).toHaveCount(2, {
    timeout: 15000,
  });
  await expect(other.getByText(/Online · Alex · Art/)).toHaveCount(1);
  stage = "optional booking";
  page = owner;
  const southPath = path.replace(north, south).replace(a, c);
  await owner.goto(southPath);
  await owner.getByText("Schedule imported class", { exact: true }).click();
  await field(owner, "start").fill(
    sql("select to_char(now()+interval '12 days','YYYY-MM-DD')||'T11:00'"),
  );
  await field(owner, "optional").check();
  await button(owner, "Schedule class").click();
  const optionQuery =
    "select slot from campus_options co join campus_students s on s.id=co.student where s.code='" +
    code +
    "'";
  await expect.poll(() => sql(optionQuery), { timeout: 15000 }).toBeTruthy();
  const option = sql(optionQuery);
  await other.reload();
  await other
    .locator("#claims article")
    .filter({ hasText: "Piano C" })
    .locator("[data-booking] > summary")
    .click();
  await button(other, "Book lesson").click();
  await expect(
    other.locator("#claims article").filter({ hasText: "Piano C" }),
  ).toContainText("Reserved 1", { timeout: 15000 });
  stage = "retain booking";
  await owner.reload();
  await panel.locator(":scope > summary").click();
  await field(panel, "destination").selectOption(north + "/" + a);
  await button(panel, "Transfer and keep bookings").click();
  await expect(row).toHaveCount(0, { timeout: 15000 });
  await parent.reload();
  const returned = cards.filter({ hasText: "Remaining 3" });
  await expect(returned).toContainText("Reserved 1");
  await expect(returned).toContainText("Piano C");
  stage = "historical correction";
  sql(
    "update occurrences set starts_at=now()-interval '2 hours',ends_at=now()-interval '1 hour' where id='" +
      option +
      "'",
  );
  await owner.goto(path);
  await panel.locator(":scope > summary").click();
  await owner.getByText("Online and class history", { exact: true }).click();
  await expect(panel).toContainText("Online · Alex · Art", { timeout: 15000 });
  const record = panel
    .locator("div")
    .filter({ has: owner.locator("form:has(input[name=note])") })
    .filter({ hasText: "Piano C" })
    .last();
  for (const [mark, balance] of [
    ["present", 2],
    ["absent", 3],
    ["late", 2],
  ]) {
    await field(record, "mark").selectOption(mark);
    await field(record, "note").fill("Verified register");
    await button(record, "Save attendance").click();
    await expect(row).toContainText("Remaining " + balance, { timeout: 15000 });
    await expect(record).toContainText("· " + mark, { timeout: 15000 });
  }
  await parent.reload();
  await expect(cards.filter({ hasText: "Piano C" })).toContainText(
    "Remaining 2",
  );
  await expect(cards.filter({ hasText: "Art B" })).toContainText("Remaining 8");
  assert.equal(
    sql(
      "select count(*) from notifications n join auth.users u on u.id=n.profile_id where u.email='" +
        email("other") +
        "' and n.title_en='Learning update'",
    ),
    "5",
  );
  stage = "revoke";
  await button(parent, "End sharing").click();
  await expect(button(parent, "End sharing")).toHaveCount(0, {
    timeout: 15000,
  });
  await other.reload();
  await expect(other.locator("#claims article")).toHaveCount(0);
  await expect(other.getByText(/Online · Alex · Art/)).toHaveCount(0);
  await bookingJourney({
    sql,
    stage: (label, p) => {
      stage = label;
      page = p;
    },
    button,
    field,
    owner,
    parent,
    other,
    email,
    code,
    path,
    southPath,
    north,
    south,
    a,
    c,
  });
  stage = "unlink";
  await owner.goto(path);
  await panel.locator(":scope > summary").click();
  await button(panel, "Unlink family").click();
  await expect(panel).toContainText("Invite family", { timeout: 15000 });
  await parent.reload();
  await expect(cards).toHaveCount(0);
  console.log(
    "PASS import, reissue, recipient, link, replay, independent classes, pending lock, attendance, transfer, history, privacy, online, guardian booking, continuity, correction, removal",
  );
} catch (e) {
  console.error(
    stage,
    e.name,
    e.stack
      .split("\n")
      .filter((x) => /test-(claims|booking)-journey\.mjs:/.test(x))
      .slice(-2),
  );
  console.error(
    await page
      ?.evaluate(() =>
        Array.from(
          document.querySelectorAll("[role=alert],[role=status]"),
          (x) => x.textContent,
        )
          .join(" ")
          .replace(/[a-f0-9]{32}/gi, "[hidden]")
          .slice(0, 120),
      )
      .catch(() => ""),
  );
  process.exitCode = 1;
} finally {
  await browser.close();
}
