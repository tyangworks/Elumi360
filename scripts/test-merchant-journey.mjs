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
// Never reuse profiles or grant roles outside a disposable test stack.
assert.equal(
  sql(
    "select count(*) from auth.users where email like 'mer-check-%@example.org'",
  ),
  "0",
);
assert.equal(
  sql("select count(*) from public.providers where name='Journey Academy'"),
  "0",
);
const pw = randomUUID();
const browser = await chromium.launch();
const merchant = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const claimUrl = "/provider/claims?provider=" + merchant;
const target = "/provider/" + merchant;
assert.equal(
  sql(
    "select count(*) from public.providers where slug='bright-path-music' and id='" +
      merchant +
      "'",
  ),
  "1",
);
let step = "",
  current;
function stage(name, p) {
  console.log(name);
  step = name;
  current = p;
}
const field = (p, n) => p.locator('[name="' + n + '"]');
const button = (p, name) => p.getByRole("button", { name, exact: true });
const submit = (p) =>
  p.locator("form:has(input[name=password]) button[type=submit]").click();
async function account(role, next) {
  const p = await browser.newPage({
    baseURL: host,
    viewport: { width: 1100, height: 860 },
  });
  p.setDefaultTimeout(60000);
  p.setDefaultNavigationTimeout(45000);
  stage("account " + role, p);
  const email = "mer-check-" + role + "@example.org";
  if (role === "claim") {
    await p.goto("/providers/bright-path-music");
    await p.getByRole("link", { name: "Claim this provider" }).click();
    await p
      .locator("form")
      .getByRole("link", { name: "Create account" })
      .click();
    await p.waitForURL(
      host + "/provider/sign-up?next=" + encodeURIComponent(next),
    );
  } else
    await p.goto(
      (role === "parent" || role === "second"
        ? "/sign-up"
        : "/provider/sign-up") +
        "?next=" +
        encodeURIComponent(next),
    );
  await field(p, "email").fill(email);
  await field(p, "password").fill(pw);
  await field(p, "confirmPassword").fill(pw);
  await submit(p);
  await p.waitForURL(host + next, { timeout: 30000 });
  return p;
}
async function check(q, expected) {
  await expect.poll(() => sql(q), { timeout: 11000 }).toBe(expected);
}
const status =
  "select status from public.provider_claim_requests where provider_id='" +
  merchant +
  "' order by created_at desc limit 1";
try {
  const owner = await account("new", "/provider/create");
  stage("new provider", owner);
  if (!sql("select id from public.providers where name='Journey Academy'")) {
    await field(owner, "name").fill("Journey Academy");
    await field(owner, "initial_location_name").fill("Main studio");
    await field(owner, "initial_location_address_line1").fill("10 Test Lane");
    await field(owner, "initial_location_city").fill("Toronto");
    await field(owner, "category").selectOption({ index: 1 });
    await field(owner, "activity_category_ids").selectOption({ index: 0 });
    await field(owner, "provider_type_ids").selectOption({ index: 0 });
    await button(owner, "Save Provider profile").click();
    await owner.waitForURL(/\/provider\/[a-f0-9-]{36}$/);
  }
  assert.equal(
    sql(
      "select count(*) from public.provider_claim_requests where provider_id='" +
        merchant +
        "'",
    ),
    "0",
  );
  const claimant = await account("claim", claimUrl);
  stage("claim with evidence", claimant);
  if (!sql(status)) {
    await field(claimant, "relationship").selectOption("Owner");
    await field(claimant, "relationship_explanation").fill(
      "I manage the studio and coordinate all classes.",
    );
    await field(claimant, "evidence").setInputFiles({
      name: "studio.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
        "base64",
      ),
    });
    await button(claimant, "Claim this provider").click();
    await check(status, "pending");
    assert.equal(
      sql(
        "select count(*) from public.provider_memberships where provider_id='" +
          merchant +
          "'",
      ),
      "0",
    );
  }
  await check(
    "select count(*) from public.provider_claim_evidence e join public.provider_claim_requests c on c.id=e.claim_id where c.provider_id='" +
      merchant +
      "'",
    "1",
  );
  const admin = await account("admin", "/provider");
  sql(
    "insert into public.platform_role_assignments(profile_id,role) select id,'admin' from auth.users where email='mer-check-admin@example.org' on conflict do nothing",
  );
  stage("activation", admin);
  const created = sql(
    "select id from public.providers where name='Journey Academy'",
  );
  if (
    sql("select status from public.providers where id='" + created + "'") ===
    "inactive"
  ) {
    await admin.goto("/admin/providers/" + created);
    await button(admin, "Activate Provider").click();
    await button(admin, "Activate Provider").click();
    await check(
      "select status from public.providers where id='" + created + "'",
      "active",
    );
  }
  assert.equal(
    sql(
      "select count(*) from public.locations where provider_id='" +
        created +
        "' and name='Main studio'",
    ),
    "1",
  );
  stage("admin categories", admin);
  await admin.goto("/admin/taxonomy");
  await admin.locator("#new-taxonomy").waitFor({ state: "attached" });
  await expect(admin.locator("body")).toContainText("Independent instructor");
  stage("review", admin);
  await admin.goto("/admin/operations#claims");
  if (sql(status) === "pending") {
    await admin.locator("#claims summary").first().click();
    const evidence = await admin
      .locator("#claims a")
      .first()
      .getAttribute("href");
    assert.equal(new URL(evidence).origin, "http://127.0.0.1:55421");
    assert.equal((await admin.request.get(evidence)).status(), 200);
    console.log("proof opened");
    await admin
      .locator("textarea[id^=claim-reason]")
      .first()
      .fill("Please confirm the location");
    await button(admin, "Request information").first().click();
    await check(status, "needs_information");
  }
  if (sql(status) === "needs_information") {
    stage("resubmit", claimant);
    await claimant.reload();
    await field(claimant, "applicant_note").fill(
      "Our main studio is in Toronto.",
    );
    await button(claimant, "Resubmit claim").click();
    await check(status, "pending");
  }
  stage("approval", admin);
  if (sql(status) !== "approved") {
    await admin.reload();
    await admin.locator("#claims summary").first().click();
    await button(admin, "Approve claim").first().click();
    await check(status, "approved");
  }
  stage("two campuses", claimant);
  for (const room of ["North Campus", "South Campus"]) {
    await claimant.goto(target + "/locations");
    await button(claimant, "Add location").click();
    await field(claimant, "name").fill(room);
    await field(claimant, "address_line1").fill(
      room === "North Campus" ? "1 Test Road" : "2 Test Road",
    );
    await field(claimant, "city").fill("Toronto");
    await button(claimant, "Save location").click();
    await claimant.getByRole("heading", { name: room, exact: true }).waitFor();
  }
  const north = sql(
    "select id from locations where provider_id='" +
      merchant +
      "' and name='North Campus'",
  );
  await claimant.goto(target + "/profile");
  await field(claimant, "campus_source").selectOption(north);
  await field(claimant, "locality").fill("");
  await button(claimant, "Fill empty city and region").click();
  await expect(field(claimant, "locality")).toHaveValue("Toronto");
  await admin.goto("about:blank");
  const teacher = await account("teacher", "/provider");
  const substitute = await account("substitute", "/provider");
  const staff = await account("staff", "/provider");
  for (const [role, page] of [
    ["teacher", teacher],
    ["substitute", substitute],
    ["staff", staff],
  ]) {
    stage("invite " + role, claimant);
    await claimant.goto(target + "/team");
    await claimant
      .locator("#invite-email")
      .fill("mer-check-" + role + "@example.org");
    await claimant
      .locator("#invite-role")
      .selectOption(role === "staff" ? "staff" : "teacher");
    if (role !== "staff")
      await field(claimant, "teacher_location_id").selectOption(north);
    await button(claimant, "Create invitation").click();
    const invitation = await claimant
      .getByLabel("Invitation link", { exact: true })
      .inputValue();
    if (!invitation.startsWith(host + "/invitations/"))
      throw Error("Invalid invitation URL");
    if (role === "teacher") {
      await owner.goto(invitation);
      await button(owner, "Accept & Open Workspace").click();
      await owner.getByRole("alert").first().waitFor();
    }
    stage("accept " + role, page);
    await page.goto(invitation);
    await button(page, "Accept & Open Workspace").click();
    await page.waitForURL(
      role !== "staff" ? host + "/provider/teaching" : host + target,
    );
    if (role !== "staff") {
      await expect(page.getByText(/North Campus/)).toBeVisible();
      await expect(page.getByText(/South Campus/)).toHaveCount(0);
      await page.goto(target + "/enrollments");
      await page.waitForURL(/provider\?provider=all/);
    } else {
      await page.goto(target + "/team");
      await page.getByText(/Only the owner/).waitFor();
      await expect(page.locator("#invite-email")).toHaveCount(0);
    }
  }
  await claimant.goto(target + "/programs");
  for (const p of [owner, teacher, staff, substitute])
    await p.goto("about:blank");
  stage("manage programs", claimant);
  await button(claimant, "Create program").waitFor();
  const title = "Music Lab";
  const programQuery =
    "select status from public.programs where provider_id='" +
    merchant +
    "' and title_en='Music Lab'";
  if (!sql(programQuery)) {
    await button(claimant, "Create program").click();
    await claimant
      .locator('input[name=location_ids][value="' + north + '"]')
      .check();
    await field(claimant, "activity_category_id").selectOption({ index: 1 });
    await field(claimant, "title_en").fill(title);
    await field(claimant, "title_zh").fill("音乐实验室");
    await field(claimant, "course_kind").selectOption("pack");
    await field(claimant, "pack_size").fill("4");
    await field(claimant, "amount").fill("89.90");
    await field(claimant, "description_en").fill("Learn to draw and paint.");
    await button(claimant, "Save program").click();
    await check(programQuery, "draft");
    await check(
      "select price_cents||'-'||course_kind||'-'||pack_size from programs where title_en='Music Lab'",
      "8990-pack-4",
    );
  }
  if (sql(programQuery) !== "published") {
    await button(claimant, "Publish").first().click();
    await check(programQuery, "published");
  }
  await claimant.reload();
  if (
    sql(
      "select price_cents is null from public.programs where title_en='Music Lab'",
    ) === "t"
  ) {
    await button(claimant, "Set free enrollment").click();
    await button(claimant, "Confirm change").click();
    await check(
      "select price_cents from public.programs where title_en='Music Lab'",
      "0",
    );
    console.log("free enabled");
  }
  await claimant
    .getByRole("link", { name: /Manage sessions/ })
    .first()
    .click();
  stage("session", claimant);
  const sessionQuery =
    "select status from public.sessions where title_en='Weekend Music'";
  const day = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  if (!sql(sessionQuery)) {
    await button(claimant, "Add session").first().click();
    await expect(field(claimant, "location_ids")).toBeChecked();
    await field(claimant, "title_en").fill("Weekend Music");
    await field(claimant, "title_zh").fill("音乐班");
    await field(claimant, "amount").fill("0");
    await field(claimant, "starts_on").fill(day);
    await field(claimant, "ends_on").fill(day);
    await field(claimant, "recurrence_frequency").selectOption("once");
    await field(claimant, "start_time").fill("09:00");
    await field(claimant, "end_time").fill("10:00");
    await button(claimant, "Save session").click();
    await check(sessionQuery, "draft");
    await check(
      "select price_cents from sessions where title_en='Weekend Music'",
      "0",
    );
  }
  if (sql(sessionQuery) !== "published") {
    await button(claimant, "Publish").first().click();
    await check(sessionQuery, "published");
  }
  await claimant.reload();
  await claimant
    .getByRole("link", { name: /^Class dates/ })
    .first()
    .click();
  stage("class date", claimant);
  const slotQuery =
    "select o.id from public.occurrences o join public.sessions s on s.id=o.session_id where s.title_en='Weekend Music'";
  if (!sql(slotQuery)) {
    await expect(field(claimant, "location_id").first()).toHaveValue(north);
    await field(claimant, "starts_at").fill(day + "T09:00");
    await field(claimant, "ends_at").fill(day + "T10:00");
    await button(claimant, "Add occurrence").click();
    await expect.poll(() => sql(slotQuery), { timeout: 11000 }).not.toBe("");
  }
  await claimant.reload();
  stage("teacher schedule", teacher);
  await teacher.goto("/provider/teaching");
  await teacher.getByText(/Weekend Music/).waitFor();
  await expect(teacher.getByText(/South Campus/)).toHaveCount(0);
  stage("capacity", claimant);
  await claimant.getByRole("link", { name: /Manage capacity/ }).click();
  const inventoryQuery =
    "select capacity from public.occurrence_inventory where occurrence_id=(" +
    slotQuery +
    ")";
  if (!sql(inventoryQuery)) {
    await field(claimant, "capacity").fill("1");
    await button(claimant, "Add Inventory").click();
    await check(inventoryQuery, "1");
  }
  const lessonId = sql(slotQuery);
  const teacherId = (role) =>
    sql(
      "select id from provider_invitations where provider_id='" +
        merchant +
        "' and email='mer-check-" +
        role +
        "@example.org' and status='accepted'",
    );
  const management = target + "/teaching";
  const card = (p) => p.locator("#lesson-" + lessonId);
  stage("booking policy", claimant);
  await claimant.goto(management);
  await claimant.locator("#booking-rules summary").click();
  for (const [name, value] of Object.entries({
    leave_hours: "2",
    makeup_days: "14",
    cancel_hours: "1",
    validity_days: "60",
  }))
    await field(claimant, name).fill(value);
  await field(claimant, "charge_absent").check();
  await button(claimant, "Save booking rules").click();
  await check(
    "select validity_days from provider_booking_rules where provider_id='" +
      merchant +
      "'",
    "60",
  );
  await claimant.reload();
  await expect(claimant.locator("#booking-rules")).toContainText(
    "Absence costs one credit",
  );
  stage("bind class teacher", claimant);
  await card(claimant)
    .locator("select[name=teacher]")
    .selectOption(teacherId("teacher"));
  await button(claimant, "Set class teacher").click();
  await check(
    "select count(*) from lesson_teaching where occurrence_id='" +
      lessonId +
      "' and not override_lead",
    "1",
  );
  await teacher.goto("/provider/teaching");
  await card(teacher)
    .getByText(/Weekend Music/)
    .first()
    .waitFor();
  const parent = await account("parent", "/providers/bright-path-music");
  async function childProfile(page, name) {
    await page.goto("/account/family");
    await page.locator("#child-name").fill(name);
    await button(page, "Save Child Profile").click();
    await page.getByRole("heading", { name, exact: true }).waitFor();
    await page.goto("/providers/bright-path-music");
  }
  await childProfile(parent, "Casey");
  stage("enroll", parent);
  const orders =
    "select count(*) from public.enrollments where provider_id='" +
    merchant +
    "' and status=";
  if (sql(orders + "'confirmed'") === "0") {
    await parent
      .getByRole("link", { name: "Enroll", exact: true })
      .first()
      .click();
    await parent.getByRole("heading", { name: title, exact: true }).waitFor();
    await parent
      .getByRole("combobox", { name: /Child profile/ })
      .selectOption({ label: "Casey" });
    await expect(parent.getByText(/New packs valid for 60 days/)).toBeVisible();
    await button(parent, "Review enrollment").click();
    await button(parent, "Confirm free enrollment").click();
    await parent
      .getByRole("heading", { name: "Enrollment confirmed" })
      .waitFor();
  }
  const second = await account("second", "/providers/bright-path-music");
  await childProfile(second, "Lee");
  stage("waitlist", second);
  if (sql(orders + "'waitlisted'") === "0") {
    await second
      .getByRole("link", { name: "View waitlist", exact: true })
      .first()
      .click();
    await second
      .getByRole("combobox", { name: /Child profile/ })
      .selectOption({ label: "Lee" });
    await button(second, "Review enrollment").click();
    await button(second, "Join waitlist").click();
    await second.getByRole("heading", { name: "On the waitlist" }).waitFor();
  }
  stage("staff roster", staff);
  await staff.goto(target + "/enrollments");
  await staff
    .getByText(/Music Lab/)
    .first()
    .waitFor();
  await second.goto("about:blank");
  stage("teacher requests leave", teacher);
  await button(teacher, "Request leave").click();
  await button(teacher, "Withdraw request").waitFor();
  stage("approve substitute", claimant);
  await claimant.goto(management);
  await card(claimant)
    .locator("select[name=teacher]")
    .selectOption(teacherId("substitute"));
  await button(claimant, "Approve with substitute").click();
  await check(
    "select invitation_id from lesson_teaching where occurrence_id='" +
      lessonId +
      "'",
    teacherId("substitute"),
  );
  await teacher.reload();
  await expect(card(teacher)).toHaveCount(0);
  await substitute.goto("/provider/teaching");
  await button(substitute, "Request leave").waitFor();
  stage("move lesson", claimant);
  await claimant.reload();
  await card(claimant)
    .locator("summary")
    .filter({ hasText: "Reschedule" })
    .click();
  const today = sql(
    "select to_char(now() at time zone 'America/Toronto','YYYY-MM-DD')",
  );
  await field(claimant, "start").fill(today + "T22:00");
  await field(claimant, "end").fill(today + "T23:59");
  await button(claimant, "Save and notify families").click();
  await check(
    "select to_char(starts_at at time zone 'America/Toronto','YYYY-MM-DD HH24:MI') from occurrences where id='" +
      lessonId +
      "'",
    today + " 22:00",
  );
  stage("parent notifications", parent);
  await parent.goto("/account/notifications");
  await parent
    .getByRole("heading", { name: "Substitute teacher arranged" })
    .waitFor();
  await parent
    .getByRole("heading", { name: "Class time or campus changed" })
    .waitFor();
  await parent.getByText(/22:00/).first().waitFor();
  stage("confirmed attendance", staff);
  await staff.goto(management);
  await card(staff)
    .locator("summary")
    .filter({ hasText: "Attendance" })
    .click();
  await expect(button(staff, "Present")).toHaveCount(1);
  await button(staff, "Present").click();
  const markQuery =
    "select mark from lesson_attendance a join enrollments e on e.id=a.enrollment_id where e.occurrence_id='" +
    lessonId +
    "'";
  await check(markQuery, "present");
  await staff.reload();
  await card(staff)
    .locator("summary")
    .filter({ hasText: "Attendance" })
    .click();
  await button(staff, "Late").click();
  await check(markQuery, "late");
  await button(staff, "Not marked").click();
  await check(markQuery, "unmarked");

  stage("remove access", claimant);
  await claimant.goto(target + "/team");
  claimant.on("dialog", (dialog) => dialog.accept());
  await claimant
    .locator(".dashboard-card")
    .filter({ hasText: "mer-check-teacher@example.org" })
    .getByRole("button", { name: "Revoke", exact: true })
    .click();
  await claimant.getByText("Access removed").waitFor();
  await teacher.goto("/provider/teaching");
  await teacher.getByText("No active campus access.").waitFor();
  await button(claimant, "Remove staff access").click();
  await button(claimant, "Remove staff access").waitFor({ state: "detached" });
  await staff.goto(target + "/enrollments");
  await staff.waitForURL(/provider\?provider=all/);
  await teacher.close();
  await staff.close();
  stage("roster", claimant);
  await claimant.goto(target + "/enrollments");
  await claimant
    .locator("li")
    .filter({ hasText: "Music Lab" })
    .filter({ hasText: /confirmed/i })
    .first()
    .waitFor();
  await claimant
    .locator("li")
    .filter({ hasText: "Music Lab" })
    .filter({ hasText: /waitlisted/i })
    .first()
    .waitFor();
  stage("roster filter and cancellation", claimant);
  await field(claimant, "slot").selectOption(sql(slotQuery));
  await field(claimant, "status").selectOption("confirmed");
  await button(claimant, "Filter").click();
  await claimant.waitForURL(/status=confirmed/);
  const cards = claimant.locator("li").filter({ hasText: title });
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText("Weekend Music");
  await expect(cards).toContainText("America/Toronto");
  await button(claimant, "Cancel").click();
  await button(claimant, "Confirm cancellation").click();
  await check(
    "select confirmed_count from public.occurrence_inventory where occurrence_id=(" +
      slotQuery +
      ")",
    "0",
  );
  await check(orders + "'waitlisted'", "1");
  await parent.goto("/account/enrollments");
  await parent
    .locator("li[id^=order-]")
    .filter({ hasText: "Cancelled" })
    .first()
    .waitFor();
  await (
    await import("./test-student-journey.mjs")
  ).studentJourney({
    parent,
    claimant,
    substitute,
    sql,
    stage,
    button,
    field,
    lessonId,
    teacherId,
    management,
    check,
  });

  await (
    await import("./test-admissions-journey.mjs")
  ).admissionsJourney({
    parent,
    claimant,
    childProfile,
    teacherId,
    sql,
    stage,
    button,
    field,
    lessonId,
    management,
    check,
  });
  await (
    await import("./test-campus-journey.mjs")
  ).campusJourney({ claimant, substitute, sql, stage, button, field, check });
  await substitute.close();
  stage("unrelated merchant denied", owner);
  await owner.goto(target + "/enrollments");
  await owner.waitForURL(/provider\?provider=all/);
  await expect(owner.getByText(title, { exact: true })).toHaveCount(0);
  console.log("released, waitlist preserved");
  stage("workspace isolation", claimant);
  for (const p of [claimant, admin]) {
    await p.goto(host + "/account");
    await p.locator("header summary").filter({ hasText: "Switch" }).click();
    if (
      (await p.locator('header details a[href="/admin"]').count()) !==
      (p === admin ? 1 : 0)
    )
      throw Error("Unexpected admin entry");
    await p.locator('header details a[href="/provider"]').click();
    await p.waitForURL(host + "/provider");
    await p.locator("header summary").filter({ hasText: "Switch" }).click();
    await p.locator('header details a[href="/account"]').click();
    await p.waitForURL(host + "/account");
  }
  await claimant.goto(host + "/provider/sign-in?next=%2Fprovider%2Fclaims");
  await claimant.waitForURL(host + "/provider/claims");
  await admin.close();
  await claimant.close();
  stage("private family address", parent);
  await parent.goto("/account/profile");
  await field(parent, "address_line1").fill("21 Example Lane");
  await field(parent, "city").fill("Ottawa");
  await field(parent, "postal_code").fill("K1A 0A1");
  await button(parent, "Save profile").click();
  await parent.getByText("Profile saved.", { exact: true }).waitFor();
  await parent.reload();
  await expect(field(parent, "address_line1")).toHaveValue("21 Example Lane");
  await second.goto("/account/profile");
  await expect(field(second, "address_line1")).toHaveValue("");
  await parent.close();
  await second.close();
  stage("second organization", owner);
  await owner.goto("/provider/create");
  await field(owner, "name").fill("Second Journey Studio");
  await field(owner, "initial_location_name").fill("East studio");
  await field(owner, "initial_location_address_line1").fill("20 Test Lane");
  await field(owner, "initial_location_city").fill("Ottawa");
  await field(owner, "category").selectOption({ index: 1 });
  await field(owner, "activity_category_ids").selectOption({ index: 0 });
  await field(owner, "provider_type_ids").selectOption({ index: 0 });
  await button(owner, "Save Provider profile").click();
  await owner.waitForURL(/\/provider\/[a-f0-9-]{36}$/);
  const other = new URL(owner.url()).pathname.split("/").pop();
  assert.notEqual(created, other);
  stage("switch between both organizations", owner);
  await owner.goto("/provider");
  for (const [id, name, room, hidden] of [
    [created, "Journey Academy", "Main studio", "East studio"],
    [other, "Second Journey Studio", "East studio", "Main studio"],
    [created, "Journey Academy", "Main studio", "East studio"],
  ]) {
    await owner.locator('select[name="provider"]').selectOption(id);
    await button(owner, "Open workspace").click();
    await owner.waitForURL(host + "/provider?provider=" + id);
    await expect(owner.locator("#provider-dashboard-title")).toHaveText(name);
    await owner.goto("/provider/" + id + "/locations");
    await owner.getByRole("heading", { name: room, exact: true }).waitFor();
    await expect(
      owner.getByRole("heading", { name: hidden, exact: true }),
    ).toHaveCount(0);
    await expect(
      owner.locator('a[href*="google.com/maps/dir"]').first(),
    ).toHaveAttribute(
      "href",
      new RegExp(id === created ? "Toronto" : "Ottawa"),
    );
  }
  stage("public directions", owner);
  await owner.goto(
    "/providers/" +
      sql("select slug from providers where id='" + created + "'"),
  );
  await expect(
    owner.locator('a[href*="google.com/maps/dir"]').first(),
  ).toHaveAttribute("href", /10%20Test%20Lane/);
  console.log("PASS");
} catch (e) {
  console.log(
    "STOP",
    step,
    e.name,
    current
      ?.url()
      .split("?")[0]
      .replace(/invitations\/.*/, "invitations/redacted"),
  );

  console.log(
    e.stack
      ?.split("\n")
      .filter((x) =>
        /test-(merchant|student|admissions|campus)-journey.mjs/.test(x),
      )
      .slice(-2),
  );
  process.exitCode = 1;
} finally {
  await browser.close();
}
