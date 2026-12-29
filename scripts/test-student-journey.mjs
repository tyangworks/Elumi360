import { expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
export async function studentJourney({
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
}) {
  stage("create siblings", parent);
  await parent.goto("/account/family");
  for (const name of ["River", "Sky"]) {
    await parent.locator("#child-name").fill(name);
    await parent.locator("#child-birth-year").fill("2017");
    await button(parent, "Save Child Profile").click();
    await parent.getByRole("heading", { name, exact: true }).waitFor();
  }
  const from = randomUUID(),
    to = randomUUID(),
    session = randomUUID();
  sql(`begin;insert into sessions(id,program_id,slug,title_en,title_zh,status,price_cents) select '${session}',program_id,'student-lab','Practice group','练习班','published',0 from sessions where id=(select session_id from occurrences where id='${lessonId}');
insert into session_locations(session_id,location_id) select '${session}',location_id from occurrences where id='${lessonId}';
insert into occurrences(id,session_id,location_id,starts_at,ends_at,timezone,status) select '${from}',session_id,location_id,starts_at+interval '2 days',ends_at+interval '2 days',timezone,status from occurrences where id='${lessonId}';
insert into occurrences(id,session_id,location_id,starts_at,ends_at,timezone,status) select '${to}','${session}',location_id,starts_at+interval '22 hours',ends_at+interval '22 hours',timezone,status from occurrences where id='${lessonId}';
insert into occurrence_inventory(occurrence_id,capacity) values ('${from}',2),('${to}',2);commit;`);
  stage("sibling bookings", parent);
  for (const name of ["River", "Sky"]) {
    await parent.goto("/enroll/" + from);
    await parent
      .getByRole("combobox", { name: /Child profile/ })
      .selectOption({ label: name });
    await button(parent, "Review enrollment").click();
    await expect(parent.getByText(new RegExp("× 1 · " + name))).toBeVisible();
    await button(parent, "Confirm free enrollment").click();
    await parent
      .getByRole("heading", { name: "Enrollment confirmed" })
      .waitFor();
  }
  await check(
    "select count(distinct child_id) from enrollments where status='confirmed' and occurrence_id='" +
      from +
      "'",
    "2",
  );
  stage("student leave", parent);
  await parent.goto("/account/family");
  const row = (p, n) => p.locator('[data-student="' + n + '"]');
  await button(row(parent, "River"), "Request student leave").click();
  await row(parent, "River")
    .getByText(/Leave pending/)
    .waitFor();
  await claimant.goto(management);
  stage("approve student", claimant);
  await button(row(claimant, "River"), "Approve leave").click();
  await expect(row(claimant, "River")).toHaveCount(0);
  stage("makeup and transfer", parent);
  await parent.reload();
  parent.on("dialog", (d) => d.accept());
  for (const [n, summary, action] of [
    ["River", "Choose makeup", "Confirm makeup"],
    ["Sky", "Transfer lesson", "Confirm transfer"],
  ]) {
    const r = row(parent, n);
    await r.getByText(summary, { exact: true }).click();
    await r.locator('input[value^="' + to + '"]').check();
    await button(r, action).click();
    await expect(r).toHaveCount(2, { timeout: 12000 });
  }
  await check(
    "select confirmed_count from occurrence_inventory where occurrence_id='" +
      from +
      "'",
    "0",
  );
  await check(
    "select confirmed_count from occurrence_inventory where occurrence_id='" +
      to +
      "'",
    "2",
  );
  stage("independent attendance", claimant);
  await claimant.reload();
  const lesson = claimant.locator("#lesson-" + to);
  await lesson
    .locator("select[name=teacher]")
    .selectOption(teacherId("substitute"));
  await button(lesson, "Set class teacher").click();
  await check(
    "select count(*) from lesson_teaching where occurrence_id='" + to + "'",
    "1",
  );
  // Advance only the isolated booked lesson to today's attendance window.
  sql(
    "update occurrences set starts_at=starts_at-interval '24 hours',ends_at=ends_at-interval '24 hours' where id='" +
      to +
      "'",
  );
  await claimant.reload();
  await lesson.locator("summary").filter({ hasText: "Attendance" }).click();
  await lesson.getByText(/River/).waitFor();
  await button(lesson.getByText(/River/).locator(".."), "Present").click();
  await check(
    "select count(*) from lesson_attendance a join enrollments e on e.id=a.enrollment_id where e.occurrence_id='" +
      to +
      "' and mark='present'",
    "1",
  );
  // Advance the isolated lesson lifecycle without waiting for its wall-clock end.
  sql("update occurrences set status='completed' where id='" + to + "'");
  stage("feedback", substitute);
  await substitute.goto("/provider/teaching");
  await expect(row(substitute, "Sky")).toHaveCount(0);
  await field(row(substitute, "River"), "feedback").fill(
    "Practice rhythm slowly",
  );
  await button(substitute, "Publish feedback").click();
  await substitute
    .locator("#students p")
    .filter({ hasText: "Practice rhythm slowly" })
    .waitFor();
  stage("family record", parent);
  await parent.reload();
  await expect(parent.locator('[data-balance="River"]')).toContainText(
    "Remaining 3",
  );
  await expect(parent.locator('[data-balance="Sky"]')).toContainText(
    "Reserved 1",
  );
  await expect(
    row(parent, "River").filter({ hasText: "Present" }),
  ).toContainText("Practice rhythm slowly");
  await expect(
    row(parent, "Sky").filter({ hasText: "Confirmed" }),
  ).toContainText("Not marked");

  stage("pack history and validity", claimant);
  const pack = claimant.locator('[data-balance="River"]');
  const parentPack = parent.locator('[data-balance="River"]');
  const query =
    " from course_packs b join family_children c on c.id=b.child_id where c.display_name='River'";
  async function adjust(kind, action, units, days) {
    await claimant.goto(management);
    await pack.getByText("Manage pack", { exact: true }).click();
    await field(pack, "pack_action").selectOption(kind);
    if (units) await field(pack, "units").fill(String(units));
    if (days) await field(pack, "days").fill(String(days));
    const rev = sql("select revision" + query);
    await button(pack, action).click();
    await expect
      .poll(() => sql("select revision" + query), { timeout: 16000 })
      .not.toBe(rev);
  }
  await adjust("gift", "Gift", 2);
  await adjust("freeze", "Freeze");
  await parent.reload();
  await expect(parentPack).toContainText("Available 0");
  await expect(parentPack).toContainText("Frozen");
  await adjust("resume", "Resume");
  await adjust("extend", "Extend", 0, 10);
  await check("select units" + query, "6");
  // Advance expiry in the isolated test database only.
  sql(
    "update course_packs set expires_at=now()-interval '1 hour' where pack_id=(select b.pack_id" +
      query +
      ")",
  );
  await parent.reload();
  await expect(parentPack).toContainText("Expired");
  await expect(parentPack).toContainText("Available 0");
  await adjust("renew", "Renew", 4, 30);
  await parent.reload();
  await expect(parentPack).toContainText("Remaining 9");
  await expect(parentPack).toContainText("Available 9");
  await expect(parentPack).toContainText("Renew +4");
  await expect(parent.locator('[data-balance="Sky"]')).toContainText(
    "Reserved 1",
  );
}
