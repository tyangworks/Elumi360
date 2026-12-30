import { randomUUID } from "node:crypto";
import { expect } from "@playwright/test";
export async function admissionsJourney({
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
}) {
  stage("family inquiry", parent);
  await childProfile(parent, "Piper");
  await parent.locator("#inquiry-subject").fill("Piano introduction");
  await parent
    .locator("#inquiry-message")
    .fill("May Piper try a piano lesson this week?");
  await button(parent, "Send Inquiry").click();
  await check(
    "select count(*) from provider_inquiries where subject='Piano introduction'",
    "1",
  );
  const org = management.split("/")[2];
  const home = "/provider?provider=" + org;
  stage("owner daily inquiry task", claimant);
  await claimant.goto(home);
  await claimant.getByRole("link", { name: /Open inquiries.*1/ }).click();
  await claimant.waitForURL(/queue=open/);
  let instructorSlot;
  const board = management.replace("/teaching", "/students");
  const card = claimant
    .locator("article")
    .filter({ hasText: "Piano introduction" })
    .last();
  for (const kind of ["trial", "pack"]) {
    const program = randomUUID(),
      session = randomUUID();
    let slot = randomUUID();
    stage("create " + kind + " fixture", claimant);
    sql(`begin;
insert into programs(id,provider_id,activity_category_id,slug,title_en,title_zh,status,price_cents,course_kind,pack_size)
select '${program}',provider_id,activity_category_id,'piano-${kind}','Piano ${kind}','钢琴${kind}','published',0,'${kind}',${kind === "trial" ? "null" : 2} from programs where title_en='Music Lab';
insert into sessions(id,program_id,slug,title_en,title_zh,status,price_cents) values ('${session}','${program}','piano-${kind}','Piano group','钢琴班','published',0);
insert into session_locations(session_id,location_id) select '${session}',location_id from occurrences where id='${lessonId}';
insert into occurrences(id,session_id,location_id,starts_at,ends_at,timezone,status) select '${slot}','${session}',location_id,now()+interval '3 days',now()+interval '3 days 1 hour',timezone,'scheduled' from occurrences where id='${lessonId}';
insert into occurrence_inventory(occurrence_id,capacity) values ('${slot}',3);commit;`);
    stage("staff follow-up " + kind, claimant);
    await claimant.goto(board);
    if (kind === "trial") {
      stage("assign intake and tag family", claimant);
      await card
        .locator("summary")
        .filter({ hasText: "Assignment & tags" })
        .click();
      await field(card, "assignee").selectOption({ index: 1 });
      await field(card, "tags").fill("Piano, Beginner，Piano");
      await button(card, "Save assignment").click();
      await check(
        "select count(*) from family_accounts where assignee is not null and cardinality(tags)=2",
        "1",
      );
      await card.locator("summary").filter({ hasText: "Beginner" }).waitFor();
      await claimant.getByText("Renewal settings", { exact: true }).click();
      await field(claimant, "low").fill("1");
      await field(claimant, "days").fill("0");
      await button(claimant, "Save reminders").click();
      await check(
        "select count(*) from renewal_settings where low_units=1",
        "1",
      );
      await field(card, "reply_message").fill(
        "Welcome to the introductory class!",
      );
      await button(card, "Reply").click();
      await card.getByText(/Welcome to the introductory/).waitFor();
    } else await card.getByText(/Piper · Trial attended/).waitFor();
    await card
      .locator("summary")
      .filter({ hasText: "Follow-up & invitations" })
      .click();
    await field(card, "note").fill("Private piano intake");
    await field(card, "due").fill(
      sql("select (now() at time zone 'America/Toronto')::date"),
    );
    await field(card, "slot").selectOption(slot);
    await button(card, "Save follow-up").click();
    await check(
      "select count(*) from admission_events where slot='" + slot + "'",
      "1",
    );
    await check(
      "select confirmed_count+held_count+reserved_count from occurrence_inventory where occurrence_id='" +
        slot +
        "'",
      "0",
    );
    if (kind === "trial") {
      stage("calendar and alternate trial invitation", claimant);
      const alternate = randomUUID();
      sql(
        "insert into occurrences(id,session_id,location_id,starts_at,ends_at,timezone,status) select '" +
          alternate +
          "',session_id,location_id,starts_at+interval '2 days',ends_at+interval '2 days',timezone,status from occurrences where id='" +
          slot +
          "';insert into occurrence_inventory(occurrence_id,capacity) values('" +
          alternate +
          "',3)",
      );
      await claimant.goto(board);
      await claimant.getByRole("button", { name: /Today .*1/ }).click();
      await claimant
        .getByRole("combobox", { name: /Customer tag/ })
        .selectOption("Beginner");
      await card
        .locator("summary")
        .filter({ hasText: "Follow-up & invitations" })
        .click();
      await card.getByRole("checkbox", { name: /Re-invite/ }).check();
      await expect(
        field(card, "slot").locator("option").filter({ hasText: "Regular" }),
      ).toHaveCount(0);
      await field(card, "note").fill("Alternative date");
      await field(card, "due").fill(
        sql("select (now() at time zone 'America/Toronto')::date"),
      );
      await field(card, "slot").selectOption(alternate);
      await button(card, "Save follow-up").click();
      await check(
        "select count(*) from admission_events where slot='" + alternate + "'",
        "1",
      );
      slot = alternate;
    }
    stage("parent confirms " + kind, parent);
    await parent.goto("/account/notifications");
    await expect(parent.getByText(/Private piano intake/)).toHaveCount(0);
    await parent.locator('a[href="/enroll/' + slot + '"]').click();
    await parent
      .getByRole("combobox", { name: /Child profile/ })
      .selectOption({ label: "Piper" });
    await button(parent, "Review enrollment").click();
    await button(parent, "Confirm free enrollment").click();
    await parent
      .getByRole("heading", { name: "Enrollment confirmed" })
      .waitFor();
    if (kind === "trial") {
      stage("reschedule trial", parent);
      const next = randomUUID();
      sql(
        "insert into occurrences(id,session_id,location_id,starts_at,ends_at,timezone,status) select '" +
          next +
          "',session_id,location_id,starts_at+interval '1 day',ends_at+interval '1 day',timezone,status from occurrences where id='" +
          slot +
          "';insert into occurrence_inventory(occurrence_id,capacity) values('" +
          next +
          "',3)",
      );
      await parent.goto("/account/family");
      const trial = parent.locator('[data-student="Piper"]');
      await trial.getByText("Reschedule trial", { exact: true }).click();
      await trial.locator('input[value^="' + next + '"]').check();
      await button(trial, "Confirm reschedule").click();
      await check(
        "select confirmed_count from occurrence_inventory where occurrence_id='" +
          next +
          "'",
        "1",
      );
      await check(
        "select confirmed_count from occurrence_inventory where occurrence_id='" +
          slot +
          "'",
        "0",
      );
      slot = next;
    }
    if (kind === "pack") {
      stage("assign teacher for operating report", claimant);
      instructorSlot = slot;
      await claimant.goto(management);
      const classCard = claimant.locator("#lesson-" + slot);
      await classCard
        .locator("select[name=teacher]")
        .selectOption(teacherId("substitute"));
      await button(classCard, "Assign this lesson").click();
      await check(
        "select count(*) from lesson_teaching where occurrence_id='" +
          slot +
          "'",
        "1",
      );
    }
    stage("attendance " + kind, claimant);
    sql(
      "with fixture as (select least(now()-interval '1 hour', ((now() at time zone 'America/Toronto')::date+time '17:00') at time zone 'America/Toronto') t) update occurrences set starts_at=t,ends_at=t+interval '45 minutes' from fixture where id='" +
        slot +
        "'",
    );
    await claimant.goto(management);
    const lesson = claimant.locator("#lesson-" + slot);
    await lesson.locator("summary").filter({ hasText: "Attendance" }).click();
    await button(lesson, "Present").click();
    await check(
      "select count(*) from lesson_attendance a join enrollments e on e.id=a.enrollment_id where e.occurrence_id='" +
        slot +
        "' and mark='present'",
      "1",
    );
  }
  stage("conversion and renewal", claimant);
  await claimant.setViewportSize({ width: 375, height: 810 });
  await claimant.goto(board);
  await card.getByText(/Piper · Converted/).waitFor();
  await card.getByText(/Piano pack.*Remaining 1\/2/).waitFor();
  await claimant.locator('input[type="search"]').last().fill("Piper");
  await expect(card).toBeVisible();
  await claimant.locator('input[type="search"]').last().fill("NotInClass723");
  await expect(card).toHaveCount(0);
  await claimant.locator('input[type="search"]').last().clear();
  await claimant.setViewportSize({ width: 1100, height: 860 });
  sql("select process_admission_alerts();select process_admission_alerts()");
  await parent.goto("/account/notifications");
  await expect(
    parent
      .locator("li")
      .filter({ hasText: "Low lesson balance" })
      .filter({ hasText: "Piper" }),
  ).toHaveCount(1);
  stage("learning record and pack renewal", claimant);
  const record = card
    .locator("section")
    .filter({ hasText: "Piper · Converted" });
  const detail = record.locator("details");
  if (!(await detail.evaluate((el) => el.open)))
    await detail.locator("summary").click();
  await record.getByRole("link", { name: /Balance & renewal/ }).click();
  const pack = claimant
    .locator('[data-balance="Piper"]')
    .filter({ hasText: "Piano pack" });
  await pack.getByText("Manage pack", { exact: true }).click();
  await field(pack, "pack_action").selectOption("renew");
  await field(pack, "units").fill("3");
  await field(pack, "days").fill("30");
  await button(pack, "Renew").click();
  await check(
    "select units from course_packs b join programs g on g.id=b.program_id where g.slug='piano-pack'",
    "5",
  );
  await claimant.goto(board);
  await record.locator("summary").click();
  await record.getByText(/Renewal .*3/).waitFor();
  await parent.goto("/account/family");
  await expect(
    parent.locator('[data-balance="Piper"]').filter({ hasText: "Piano pack" }),
  ).toContainText("Remaining 4");
  stage("returning learner after renewal", parent);
  const repeat = randomUUID();
  sql(
    "insert into occurrences(id,session_id,location_id,starts_at,ends_at,timezone,status) select '" +
      repeat +
      "',o.session_id,o.location_id,now()+interval '9 days',now()+interval '9 days 1 hour',o.timezone,'scheduled' from occurrences o join sessions s on s.id=o.session_id where s.slug='piano-pack' limit 1;insert into occurrence_inventory(occurrence_id,capacity) values('" +
      repeat +
      "',3)",
  );
  await parent.goto("/enroll/" + repeat);
  await parent
    .getByRole("combobox", { name: /Child profile/ })
    .selectOption({ label: "Piper" });
  await button(parent, "Review enrollment").click();
  await button(parent, "Confirm free enrollment").click();
  await parent.getByRole("heading", { name: "Enrollment confirmed" }).waitFor();
  sql(
    "update occurrences set starts_at=now()-interval '15 minutes',ends_at=now()-interval '1 minute' where id='" +
      repeat +
      "'",
  );
  await claimant.goto(management);
  const recurring = claimant.locator("#lesson-" + repeat);
  await recurring.locator("summary").filter({ hasText: "Attendance" }).click();
  await button(recurring, "Present").click();
  await check(
    "select count(*) from lesson_attendance a join enrollments e on e.id=a.enrollment_id where e.occurrence_id='" +
      repeat +
      "' and mark='present'",
    "1",
  );
  await parent.goto("/account/family");
  await expect(
    parent.locator('[data-balance="Piper"]').filter({ hasText: "Piano pack" }),
  ).toContainText("Remaining 3");
  await claimant.setViewportSize({ width: 375, height: 820 });
  await claimant.goto(board);
  const stats = claimant.locator("dl").filter({ hasText: "Trial attendees" });
  await expect(stats).toContainText("100%");
  await expect(
    stats.locator("div").filter({ hasText: "Renewed lessons" }).locator("dd"),
  ).toHaveText("7");
  await card
    .locator("summary")
    .filter({ hasText: "Follow-up & invitations" })
    .click();
  await expect(card.getByText(/Piper .*Transferred/i).first()).toBeVisible();
  expect(
    await claimant.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  stage("operator checks and instructor attendance", claimant);
  await claimant.goto(home);
  const work = claimant.locator("#operations");
  await expect(work.locator("ol li strong")).toHaveText([
    "1",
    "1",
    "1",
    "1",
    "1",
  ]);
  await expect(work).toContainText("All-campus renewed credits · 7");
  await expect(
    work.locator("dl div").filter({ hasText: "Converted" }).locator("dd"),
  ).toHaveText("1");
  await expect(
    work.locator("li").filter({ hasText: /Cohort conversions 1/ }),
  ).toHaveCount(1);
  await expect(
    work.locator("dl div").filter({ hasText: "Credits used" }).locator("dd"),
  ).toHaveText("3");
  const cls = work.locator('[data-slot="' + instructorSlot + '"]');
  await field(cls, "mark").selectOption("present");
  await button(cls, "Save instructor attendance").click();
  await check(
    "select mark from instructor_marks where slot='" + instructorSlot + "'",
    "present",
  );
  await expect(work.getByText(/Attended 1/).first()).toBeVisible({
    timeout: 15000,
  });
  expect(
    await claimant.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await field(work, "campus").selectOption({ label: "South Campus" });
  await button(work, "Apply report").click();
  await claimant.waitForURL(/campus=.+#operations/);
  await expect(
    work.locator("dl div").filter({ hasText: "Converted" }).locator("dd"),
  ).toHaveText("0");
  await field(work, "month").fill("2020-01");
  await button(work, "Apply report").click();
  await claimant.waitForURL(/month=2020-01/);
  await expect(work).toContainText("No matching lessons");
  await claimant.setViewportSize({ width: 1100, height: 860 });
}
