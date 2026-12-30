import { expect } from "@playwright/test";
import assert from "node:assert/strict";
export async function bookingJourney({
  sql,
  stage,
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
}) {
  const second = "SECOND" + code;
  stage("two learners and an existing online booking", owner);
  sql(`begin;
 do $setup$
 declare principal uuid;family uuid;kid uuid;sid uuid;token text;ver text;slot_id uuid;q record;web uuid;
 begin
 select id into strict principal from auth.users where email='${email("owner")}';
 select id into strict family from auth.users where email='${email("other")}';
 select id into strict kid from family_children where profile_id=family;
 perform set_config('request.jwt.claim.sub',principal::text,true);
 perform campus_change('${north}','${a}','import',jsonb_build_array(jsonb_build_object('code','${second}','label','Second learner','credits',5)));
 perform campus_change('${south}','${c}','import',jsonb_build_array(jsonb_build_object('code','TARGET${code}','label','Existing','credits',3)));
 select s.id,p.version::text into strict sid,ver from campus_students s join campus_people p on p.id=s.person where s.code='${second}';
 perform offer_campus('${south}','${c}',jsonb_build_object('start',to_char(now()+interval '19 days','YYYY-MM-DD')||'T13:00','minutes',60));
 perform offer_campus('${north}','${a}',jsonb_build_object('start',to_char(now()+interval '22 days','YYYY-MM-DD')||'T13:00','minutes',60));
 select slot into strict slot_id from campus_options where student=sid;
 -- Imported attendance predating the verified association.
 insert into campus_entries(student,slot,charge_absent) values(sid,slot_id,false);
 update sessions set price_cents=0,currency='CAD' where id='${a}';
 insert into occurrences(session_id,location_id,starts_at,ends_at,timezone) select session_id,location_id,starts_at,ends_at,timezone from occurrences where id=slot_id returning id into web;
 insert into occurrence_inventory(occurrence_id,capacity) values(web,4);
 token:=family_invitation(sid,ver,'invite','${email("other")}');
 perform set_config('request.jwt.claim.sub',family::text,true);
 select * into strict q from enrollment_quote(web);
 perform submit_reviewed_enrollment(gen_random_uuid(),web,kid::text,1,'',0,'CAD',q.starts_at,q.ends_at,false);
 perform claim_student(token,kid);
 end $setup$;commit;`);
  const student = owner.locator('[data-code="' + second + '"]');
  const admin = student.locator("[data-booking]");
  async function openAdmin() {
    await owner.goto(path);
    await student.getByText(/Linked · Enrollment options/).click();
    await admin.locator(":scope > summary").click();
  }
  stage("duplicate merge", owner);
  await openAdmin();
  await button(admin, "Merge into online").click();
  await expect(admin).toContainText("Reserved 0", { timeout: 20000 });
  assert.equal(
    sql(
      "select count(*) from campus_releases h join campus_students s on h.student=s.id join enrollments e on h.online_id=e.id where s.code='" +
        second +
        "' and e.status='confirmed'",
    ),
    "1",
  );
  async function offer(day) {
    await owner.goto(path);
    await owner.getByText("Schedule imported class", { exact: true }).click();
    const date = sql(
      "select to_char(now()+interval '" + day + " days','YYYY-MM-DD')",
    );
    await field(owner, "start").fill(date + "T11:00");
    await field(owner, "optional").check();
    await field(owner, "capacity").fill("1");
    await button(owner, "Schedule class").click();
    const query =
      "select o.id from occurrences o join occurrence_inventory i on o.id=i.occurrence_id where o.session_id='" +
      a +
      "' and o.starts_at::date='" +
      date +
      "' and i.capacity=1";
    await expect.poll(() => sql(query), { timeout: 20000 }).toBeTruthy();
    return sql(query);
  }
  stage("offer limited classes", owner);
  const one = await offer(14),
    two = await offer(15);
  const target = sql(
    "select slot from campus_options co join campus_students s on s.id=co.student where s.code='TARGET" +
      code +
      "'",
  );
  async function show(p) {
    await p.reload();
    const view = p
      .locator("#claims article")
      .filter({ hasText: "Piano A" })
      .locator("[data-booking]");
    await view.locator(":scope > summary").click();
    await expect(view).toContainText("Ledger matches balance", {
      timeout: 20000,
    });
    return view;
  }
  const option = (view, id) => view.locator('[data-option="' + id + '"]');
  const booked = (view, id) => view.locator('[data-booked="' + id + '"]');
  stage("book then reschedule", parent);
  const first = await show(parent);
  await button(option(first, one), "Book lesson").click();
  await booked(first, one).waitFor();
  await field(booked(first, one), "newSlot").selectOption(two);
  await button(first, "Reschedule").click();
  await booked(first, two).waitFor();
  stage("join leave rejoin", other);
  const waiting = await show(other);
  await button(option(waiting, two), "Join waitlist").click();
  await button(waiting, "Leave waitlist").click();
  await button(option(waiting, two), "Join waitlist").click();
  await expect(waiting).toContainText("Waitlist position 1", {
    timeout: 20000,
  });
  stage("cancel and promote", parent);
  await button(booked(first, two), "Cancel booking").click();
  await expect(first).toContainText("Reserved 0", { timeout: 20000 });
  const promoted = await show(other);
  await booked(promoted, two).waitFor();
  await button(option(promoted, one), "Book lesson").click();
  await expect(promoted).toContainText("Reserved 2", { timeout: 20000 });
  stage("replace and cancel at transfer", owner);
  await openAdmin();
  await field(admin, "moveTo").selectOption(south + "/" + c);
  await field(admin, one).selectOption("cancel");
  await field(admin, two).selectOption(target);
  await button(admin, "Apply transfer plan").click();
  await expect(student).toHaveCount(0, { timeout: 20000 });
  sql(
    "update occurrences set starts_at=now()-interval '8 hours',ends_at=now()-interval '7 hours' where id='" +
      target +
      "'",
  );
  stage("attendance on new campus", owner);
  await owner.goto(southPath + "&slot=" + target);
  await button(student, "Present").click();
  await expect(student).toContainText("Remaining 4", { timeout: 20000 });
  await other.reload();
  const final = other
    .locator("#claims article")
    .filter({ hasText: "Piano C" })
    .locator("[data-booking]");
  await final.locator(":scope > summary").click();
  await expect(final).toContainText("Imported balance 4", { timeout: 20000 });
  await expect(final).toContainText("Ledger matches balance");
  assert.equal(
    sql(
      "select count(*) from campus_log l join campus_students s on s.id=l.student where s.code='" +
        second +
        "' and l.action='promoted'",
    ),
    "1",
  );
  console.log(
    "PASS exact duplicate, reschedule, waitlist, withdrawal, promotion, mixed transfer, attendance, ledger",
  );
}
