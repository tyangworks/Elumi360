import { randomUUID } from "node:crypto";
import { expect } from "@playwright/test";
export async function admissionsJourney({
  parent,
  claimant,
  childProfile,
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
  const board = management.replace("/teaching", "/students");
  const card = claimant
    .locator("article")
    .filter({ hasText: "Piano introduction" })
    .last();
  for (const kind of ["trial", "pack"]) {
    const program = randomUUID(),
      session = randomUUID(),
      slot = randomUUID();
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
    stage("attendance " + kind, claimant);
    sql(
      "update occurrences set starts_at=now()-interval '1 hour',ends_at=now()-interval '1 minute' where id='" +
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
}
